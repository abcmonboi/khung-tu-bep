// Cập nhật giá đá mặt bếp từ các trang bán → ghi ra gia-da.json (app tự đọc file này khi mở).
// Chạy:  node tools/cap-nhat-gia-da.mjs        (cần Node 18+ có sẵn fetch)
// Xem kết quả in ra, kiểm tra lại số nào lệch bất thường trước khi commit.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const TK = 'https://tongkhodamienbac.com/gia-da-ban-bep/';   // giá tiền đá theo mét dài (khổ 600), chưa gồm gia công
const GA = 'https://greenadacaocap.com/bang-gia/';           // Vicostone / Caslaquartz theo md, đã gồm gia công

// key trùng với STONES trong khung-tu-bep-chu-L.html
//  find  = chữ mốc trên trang; after = chỉ tìm sau mốc này; nth = lấy giá thứ mấy sau mốc
//  m2    = giá trên trang tính theo m² → quy đổi md khổ 600 (× 0,6)
const RULES = {
  g_trongnuoc: {url:TK, find:'Tổng hợp đá bếp Bình Định'},
  g_kimsacam:  {url:TK, find:'Kim sa cám'},
  g_denando:   {url:TK, find:'Đá bếp đen Ấn Độ'},
  g_kimsatrung:{url:TK, find:'Kim sa trung', after:'Granite'},
  g_titanium:  {url:TK, find:'Titanium Brazil'},
  g_alaska:    {url:TK, find:'Alaska White'},
  g_snow:      {url:TK, find:'Snow White'},
  m_rosso:     {url:TK, find:'Rosso Levanto'},
  m_vanmay:    {url:TK, find:'Marble vân mây'},
  nt_vanmay:   {url:TK, find:'Trắng vân mây'},
  q_vq1000:    {url:TK, find:'Vina Quartz VQ1000'},
  q_italia:    {url:TK, find:'80% thạch anh'},
  s_invisible: {url:TK, find:'nung kết invisible white'},
  q_vico_a:    {url:GA, after:'Đơn giá theo nhóm', find:'| A |', nth:2},
  q_vico_c:    {url:GA, after:'Đơn giá theo nhóm', find:'| C |', nth:2},
  q_vico_e:    {url:GA, after:'Đơn giá theo nhóm', find:'| E |', nth:2},
  q_casla:     {url:GA, find:'C/F4001', nth:1},
};

const PRICE_RE = /(\d{1,2}\.\d{3}\.\d{3}|\d{3}\.\d{3})(?!\.\d)/g;
const toText = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, ' | ').replace(/&nbsp;/g, ' ').replace(/&#8211;/g, '–').replace(/\s+/g, ' ');

const pages = {};
async function page(url){
  if (!pages[url]){
    const r = await fetch(url, {headers:{'User-Agent':'Mozilla/5.0 (cap-nhat-gia-da)'}});
    if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
    pages[url] = toText(await r.text());
  }
  return pages[url];
}
function extract(text, {find, after, nth = 1}){
  let from = 0;
  if (after){ from = text.indexOf(after); if (from < 0) return null; }
  const i = text.indexOf(find, from); if (i < 0) return null;
  const win = text.slice(i + find.length, i + find.length + 400);
  const all = [...win.matchAll(PRICE_RE)].map(m => +m[1].replace(/\./g, ''));
  return all[nth - 1] ?? null;
}

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '..', 'gia-da.json');
const old = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')).items ?? {} : {};
const today = new Date().toISOString().slice(0, 10), items = {};
let ok = 0;
for (const [k, rule] of Object.entries(RULES)){
  try {
    let v = extract(await page(rule.url), rule);
    if (v && rule.m2) v = Math.round(v * 0.6 / 1000) * 1000;
    if (!v || v < 200000 || v > 20000000){ console.log(`✗ ${k.padEnd(13)} không đọc được – giữ giá cũ`); if (old[k]) items[k] = old[k]; continue; }
    const prev = old[k]?.md, diff = prev ? ` (cũ ${prev.toLocaleString('vi-VN')}${prev !== v ? ' → ĐỔI' : ''})` : '';
    console.log(`✓ ${k.padEnd(13)} ${v.toLocaleString('vi-VN').padStart(10)} đ/md${diff}`);
    items[k] = {md:v, src:rule.url, at:today}; ok++;
  } catch (e){ console.log(`✗ ${k}: ${e.message}`); if (old[k]) items[k] = old[k]; }
}
writeFileSync(out, JSON.stringify({updated:today, note:'Giá tiền đá đ/mét dài khổ 600, lấy tự động từ trang bán – tham khảo', items}, null, 2) + '\n');
console.log(`\nĐã ghi ${out} (${ok}/${Object.keys(RULES).length} mục lấy được)`);
