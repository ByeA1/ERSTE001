import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve("dist");
const contact = "albert_z0413@hotmail.com";
const issues = [];
const rules = [
  ["其他邮箱", /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i],
  ["电话号码", /(?<![\w.])(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?![\w.])/],
  ["个人联系入口", /(?:tel|sms|weixin):|(?:微信号|手机号|QQ号|家庭住址|出生日期)\s*[:：]|linkedin\.com\/in\//i],
  ["个人署名", /设计师|相关人物|个人信息|(?:<dt>|["'])DESIGNER(?:\s*\/|<|["'])|<meta\b[^>]*(?:name|property)=["'](?:article:)?author["']/i],
  ["本机用户目录", /[a-z]:[\\/]+Users[\\/]/i],
];
let checked = 0;
for (const file of await readdir(root, { recursive: true })) {
  if (!/\.(?:html|js|ts|css|json|webmanifest|txt|md|xml|svg)$/i.test(file)) continue;
  const text = (await readFile(resolve(root, file), "utf8")).replaceAll(contact, "");
  for (const [label, pattern] of rules) {
    if (pattern.test(text)) issues.push(file + " — " + label);
  }
  checked++;
}
if (!checked || issues.length) throw Error("站点隐私检查未通过\n" + issues.join("\n"));
console.log("Privacy checks passed for " + checked + " public text files.");
