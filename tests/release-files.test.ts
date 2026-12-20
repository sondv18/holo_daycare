// SPDX-License-Identifier: GPL-3.0-or-later
// Các file đi kèm bản phát hành không còn sót tên ngành của khuôn dựng (salon / mầm non).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
const files = ['package.json', 'launcher/DaycareHoloAI.cs', 'launcher/app.manifest', 'installer/DaycareHoloAI.nsi', 'deploy/.env.example', 'docs/04-cai-dat-vps.md'].filter((f) =>
  fs.existsSync(path.join(root, f)),
);

describe('file phát hành', () => {
  it.each(files)('%s không còn tên ngành của khuôn', (f) => {
    expect(read(f)).not.toMatch(/salon|c[aắ]t t[oó]c|m[aầ]m non|preschool/i);
  });
  it('ví dụ ghim phiên bản cùng dòng với package.json (không sót 0.2 / 0.2.1 của khuôn)', () => {
    const major = (JSON.parse(read('package.json')).version as string).split('.').slice(0, 2).join('.');
    for (const f of ['deploy/.env.example', 'docs/04-cai-dat-vps.md']) {
      const pins = [...read(f).matchAll(/vd\. (\d+\.\d+)|`(\d+\.\d+)(?:\.\d+)?` \//g)].map((m) => m[1] ?? m[2]);
      expect(pins.length, f).toBeGreaterThan(0);
      for (const p of pins) expect(p, f).toBe(major);
    }
  });
  it('deploy/Caddyfile không nhắc bảng xoay tua của khuôn Salon', () => {
    expect(read('deploy/Caddyfile')).not.toMatch(/xoay tua/i);
    expect(read('deploy/Caddyfile')).toContain('# Màn hình cập nhật tức thời (SSE)');
  });
  it('mô tả launcher và package.json nói về trung tâm bán trú', () => {
    expect(read('launcher/DaycareHoloAI.cs')).toMatch(/AssemblyDescription\("Quan ly trung tam ban tru/);
    expect(JSON.parse(read('package.json')).description).toMatch(/trung tâm bán trú/);
  });
});
