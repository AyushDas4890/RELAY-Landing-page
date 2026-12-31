import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isImitation } from './graphics.ts';

test('drivers that imitate a graphics chip are told from real ones', () => {
  for (const name of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)', 'Apple Software Renderer']) assert.ok(isImitation(name), name);
  for (const name of ['ANGLE (Intel, Intel(R) UHD Graphics (0x00004626) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Apple GPU', 'Adreno (TM) 740', 'Mali-G78', 'WebKit WebGL', '']) assert.ok(!isImitation(name), name);
});
