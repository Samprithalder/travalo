'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/clsx';
import { spring, useReducedMotion } from '@/lib/motion';

interface WebGPUBackgroundProps {
  className?: string;
}

export function WebGPUBackground({ className }: WebGPUBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgpuSupported, setWebgpuSupported] = useState(false);
  const [webgpuError, setWebgpuError] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check WebGPU support
    const navigatorWithGPU = navigator as Navigator & { gpu?: any };
    if (!navigatorWithGPU.gpu) {
      setWebgpuSupported(false);
      return;
    }

    async function initWebGPU() {
      try {
        const adapter = await navigatorWithGPU.gpu!.requestAdapter({
          powerPreference: 'low-power',
        });
        if (!adapter) {
          setWebgpuSupported(false);
          return;
        }

        const device = await adapter.requestDevice({
          requiredLimits: {
            maxTextureDimension2D: 2048,
          },
        });

        const context = canvas!.getContext('webgpu') as any;
        if (!context) {
          setWebgpuSupported(false);
          return;
        }

        const format = navigatorWithGPU.gpu!.getPreferredCanvasFormat();
        context.configure({
          device,
          format,
          alphaMode: 'opaque',
        });

        // Load shader
        const shaderResponse = await fetch('/shaders/mesh.wgsl');
        const shaderCode = await shaderResponse.text();

        const pipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: {
            module: device.createShaderModule({ code: shaderCode }),
            entryPoint: 'vs_main',
          },
          fragment: {
            module: device.createShaderModule({ code: shaderCode }),
            entryPoint: 'fs_main',
            targets: [{ format }],
          },
          primitive: { topology: 'triangle-list' },
        });

        // Uniform buffer
        const uniformBuffer = device.createBuffer({
          size: 32,
          usage: 0x0040 | 0x0008, // GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });

        const bindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });

        // Mouse tracking
        let mouseX = 0;
        let mouseY = 0;
        const handleMouseMove = (e: MouseEvent) => {
          const rect = canvas!.getBoundingClientRect();
          mouseX = e.clientX - rect.left;
          mouseY = e.clientY - rect.top;
        };
        canvas!.addEventListener('mousemove', handleMouseMove);
        canvas!.addEventListener('touchmove', (e) => {
          const rect = canvas!.getBoundingClientRect();
          const touch = e.touches[0];
          mouseX = touch.clientX - rect.left;
          mouseY = touch.clientY - rect.top;
        }, { passive: true });

        let startTime = performance.now();
        let animationId: number;

        function frame() {
          const now = performance.now();
          const time = (now - startTime) / 1000;

          // Resize canvas if needed
          if (canvas!.width !== canvas!.clientWidth || canvas!.height !== canvas!.clientHeight) {
            canvas!.width = canvas!.clientWidth;
            canvas!.height = canvas!.clientHeight;
          }

          // Update uniforms
          const uniforms = new Float32Array(8); // 32 bytes
          uniforms[0] = time;
          uniforms[1] = mouseX;
          uniforms[2] = mouseY;
          uniforms[3] = 0; // padding
          uniforms[4] = canvas!.width;
          uniforms[5] = canvas!.height;
          uniforms[6] = 0; // padding
          uniforms[7] = 0; // padding

          device.queue.writeBuffer(uniformBuffer, 0, uniforms);

          // Render
          const encoder = device.createCommandEncoder();
          const textureView = context.getCurrentTexture().createView();
          const pass = encoder.beginRenderPass({
            colorAttachments: [{
              view: textureView,
              clearValue: { r: 0.98, g: 0.98, b: 0.97, a: 1.0 },
              loadOp: 'clear',
              storeOp: 'store',
            }],
          });
          pass.setPipeline(pipeline);
          pass.setBindGroup(0, bindGroup);
          pass.draw(3); // Triangle
          pass.end();
          device.queue.submit([encoder.finish()]);

          animationId = requestAnimationFrame(frame);
        }

        animationId = requestAnimationFrame(frame);
        setWebgpuSupported(true);

        return () => {
          cancelAnimationFrame(animationId);
          canvas!.removeEventListener('mousemove', handleMouseMove);
          device.destroy();
        };
      } catch (err) {
        console.warn('[Travalo] WebGPU init failed, falling back to CSS:', err);
        setWebgpuError(true);
        setWebgpuSupported(false);
      }
    }

    initWebGPU();
  }, []);

  // CSS fallback styles
  const fallbackStyle = {
    background: `
      radial-gradient(ellipse 80% 50% at 50% 0%, #E8F5E9 0%, transparent 70%),
      radial-gradient(ellipse 60% 40% at 80% 20%, #C8E6C9 0%, transparent 60%),
      radial-gradient(ellipse 50% 30% at 20% 80%, #A5D6A7 0%, transparent 50%),
      #FAFAFA
    `,
    backgroundSize: '200% 200%',
    animation: reduced ? 'none' : 'meshShift 20s ease-in-out infinite alternate',
  };

  return (
    <div
      className={cn(
        'fixed inset-0 -z-10',
        'bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#E8F5E9_0%,transparent_70%),radial-gradient(ellipse_60%_40%_at_80%_20%,#C8E6C9_0%,transparent_60%),radial-gradient(ellipse_50%_30%_at_20%_80%,#A5D6A7_0%,transparent_50%),#FAFAFA]',
        'bg-[size:200%_200%]',
        reduced ? '' : 'animate-meshShift',
        className
      )}
      style={!webgpuSupported && !webgpuError ? fallbackStyle : undefined}
      aria-hidden="true"
    >
      {webgpuSupported && (
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          aria-hidden="true"
        />
      )}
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