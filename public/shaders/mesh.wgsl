// Subtle reactive gradient mesh — Travalo background shader
// Ported from vgpu examples, optimized for <25 KB gzipped

struct Uniforms {
  uTime: f32,
  uMouse: vec2<f32>,
  uResolution: vec2<f32>,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> @builtin(position) vec4<f32> {
  // Full-screen triangle
  var positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );
  return vec4<f32>(positions[vertexIndex], 0.0, 1.0);
}

@fragment
fn fs_main(@builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
  let uv = fragCoord.xy / uniforms.uResolution;
  let time = uniforms.uTime * 0.3;
  let mouse = uniforms.uMouse / uniforms.uResolution;

  // Base color — warm alabaster with emerald tint
  var color = vec3<f32>(0.98, 0.98, 0.97);

  // Layered noise gradients
  let n1 = noise(uv * 2.0 + time * 0.5);
  let n2 = noise(uv * 4.0 - time * 0.3 + mouse * 0.5);
  let n3 = noise(uv * 8.0 + time * 0.1);

  // Emerald-tinted mesh distortion
  let distortion = n1 * 0.02 + n2 * 0.015 + n3 * 0.008;

  // Color stops
  let c1 = vec3<f32>(0.95, 0.98, 0.95); // Light emerald tint
  let c2 = vec3<f32>(0.98, 0.98, 0.97); // Alabaster
  let c3 = vec3<f32>(0.92, 0.96, 0.92); // Deeper emerald

  color = mix(c2, c1, smoothstep(0.3, 0.7, distortion + n1 * 0.5));
  color = mix(color, c3, smoothstep(0.6, 0.9, distortion + n2 * 0.3));

  // Subtle vignette
  let vignette = 1.0 - length(uv - 0.5) * 0.3;
  color *= vignette;

  return vec4<f32>(color, 1.0);
}

// Simple 2D noise
fn noise(p: vec2<f32>) -> f32 {
  let n = fract(sin(dot(p, vec2<f32>(12.9898, 78.233))) * 43758.5453);
  return n * 2.0 - 1.0;
}