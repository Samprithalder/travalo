'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/clsx';
import { useReducedMotion } from '@/lib/motion';

interface WebGPUBackgroundProps {
  className?: string;
}

/**
 * Animated WebGPU background with a CSS mesh-gradient fallback.
 *
 * The canvas is always mounted so the ref exists before the effect runs;
 * previously it only rendered after WebGPU initialised, so the effect bailed
 * out immediately and WebGPU could never start.
 */
export function WebGPUBackground({ className }: WebGPUBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgpuSupported, setWebgpuSupported] = useState(false);
  const [webgpuError, setWebgpuError] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasEl = canvas;

    // Respect reduced-motion: keep the static gradient instead of animating.
    if (reduced) return;

    const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
    if (!gpu) return;

    let cancelled = false;
    let animationId = 0;
    let device: GPUDevice | null = null;
    let uniformBuffer: GPUBuffer | null = null;
    const listeners: Array<{
      type: string;
      handler: EventListener;
      options?: AddEventListenerOptions;
    }> = [];

    const addListener = (
      type: string,
      handler: EventListener,
      options?: AddEventListenerOptions
    ) => {
      canvasEl.addEventListener(type, handler, options);
      listeners.push({ type, handler, options });
    };

    async function init() {
      try {
        const adapter = await gpu!.requestAdapter({ powerPreference: 'low-power' });
        if (!adapter || cancelled) return;

        device = await adapter.requestDevice();
        if (cancelled || !device) return;

        const context = canvasEl.getContext('webgpu');
        if (!context) return;

        const format = gpu!.getPreferredCanvasFormat();
        context.configure({ device, format, alphaMode: 'opaque' });

        const shaderResponse = await fetch('/shaders/mesh.wgsl');
        if (!shaderResponse.ok) throw new Error('Shader failed to load');
        const shaderCode = await shaderResponse.text();
        if (cancelled) return;

        const shaderModule = device.createShaderModule({ code: shaderCode });
        const pipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: { module: shaderModule, entryPoint: 'vs_main' },
          fragment: {
            module: shaderModule,
            entryPoint: 'fs_main',
            targets: [{ format }],
          },
          primitive: { topology: 'triangle-list' },
        });

        uniformBuffer = device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        const bindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });

        let mouseX = 0;
        let mouseY = 0;

        const handleMouseMove: EventListener = (event) => {
          const e = event as MouseEvent;
          const rect = canvasEl.getBoundingClientRect();
          mouseX = e.clientX - rect.left;
          mouseY = e.clientY - rect.top;
        };
        const handleTouchMove: EventListener = (event) => {
          const e = event as TouchEvent;
          const touch = e.touches[0];
          if (!touch) return;
          const rect = canvasEl.getBoundingClientRect();
          mouseX = touch.clientX - rect.left;
          mouseY = touch.clientY - rect.top;
        };

        addListener('mousemove', handleMouseMove);
        addListener('touchmove', handleTouchMove, { passive: true });

        const startTime = performance.now();
        const uniforms = new Float32Array(8);

        function frame() {
          if (cancelled || !device || !uniformBuffer || !context) return;

          const time = (performance.now() - startTime) / 1000;

          if (canvasEl.width !== canvasEl.clientWidth || canvasEl.height !== canvasEl.clientHeight) {
            canvasEl.width = canvasEl.clientWidth;
            canvasEl.height = canvasEl.clientHeight;
          }

          // WGSL layout: uTime f32 @0, uMouse vec2 @8, uResolution vec2 @16.
          // Keep index 1 as padding so mouse lands on the 8-byte alignment.
          uniforms[0] = time;
          uniforms[1] = 0;
          uniforms[2] = mouseX;
          uniforms[3] = mouseY;
          uniforms[4] = canvasEl.width;
          uniforms[5] = canvasEl.height;
          uniforms[6] = 0;
          uniforms[7] = 0;

          device.queue.writeBuffer(uniformBuffer, 0, uniforms);

          const encoder = device.createCommandEncoder();
          const textureView = context.getCurrentTexture().createView();
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: textureView,
                clearValue: { r: 0.98, g: 0.98, b: 0.97, a: 1 },
                loadOp: 'clear',
                storeOp: 'store',
              },
            ],
          });
          pass.setPipeline(pipeline);
          pass.setBindGroup(0, bindGroup);
          pass.draw(3);
          pass.end();
          device.queue.submit([encoder.finish()]);

          animationId = requestAnimationFrame(frame);
        }

        setWebgpuSupported(true);
        animationId = requestAnimationFrame(frame);
      } catch (error) {
        console.warn('[Travalo] WebGPU init failed, falling back to CSS:', error);
        if (!cancelled) {
          setWebgpuError(true);
          setWebgpuSupported(false);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationId);
      for (const { type, handler, options } of listeners) {
        canvasEl.removeEventListener(type, handler, options);
      }
      uniformBuffer?.destroy();
      device?.destroy();
    };
  }, [reduced]);

  const showFallback = !webgpuSupported || webgpuError;

  return (
    <div
      className={cn(
        'fixed inset-0 -z-10',
        'bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#E8F5E9_0%,transparent_70%),radial-gradient(ellipse_60%_40%_at_80%_20%,#C8E6C9_0%,transparent_60%),radial-gradient(ellipse_50%_30%_at_20%_80%,#A5D6A7_0%,transparent_50%),#FAFAFA]',
        showFallback && 'bg-[size:200%_200%]',
        showFallback && !reduced && 'animate-meshShift',
        className
      )}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className={cn(
          'absolute inset-0 h-full w-full transition-opacity duration-500',
          webgpuSupported ? 'opacity-100' : 'opacity-0'
        )}
        aria-hidden="true"
      />
      <style jsx global>{`
        @keyframes meshShift {
          0% { background-position: 0% 50%; }
          100% { background-position: 100% 50%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-meshShift { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
