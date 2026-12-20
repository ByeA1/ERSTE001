import fs from "node:fs/promises";

import registry from "../content/projects.json" with { type: "json" };

const requiredFields = [
  "id",
  "title",
  "en",
  "department",
  "category",
  "clearance",
  "abstract",
  "source",
  "projectId",
];
const isText = (value) => typeof value === "string" && value.trim().length > 0;

export function validateContent(content) {
  const errors = [];
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    throw new Error("档案数据必须是 JSON 对象。");
  }
  for (const key of ["categories", "columns"]) {
    const names = content[key];
    if (!Array.isArray(names) || names.length !== 5 || !names.every(isText)) {
      errors.push(`${key}：必须包含五个非空分类名称`);
    } else if (new Set(names).size !== 5 || names.includes("全部档案")) {
      errors.push(`${key}：分类名称不能重复，也不能使用“全部档案”`);
    }
  }
  const categories = Array.isArray(content.categories)
    ? content.categories
    : [];
  const columns = Array.isArray(content.columns) ? content.columns : [];
  if (
    categories.some((name) => !columns.includes(name)) ||
    columns.some((name) => !categories.includes(name))
  ) {
    errors.push("categories 与 columns 必须包含相同的五个分类（顺序可以不同）");
  }
  const records = Array.isArray(content.records) ? content.records : [];
  if (!records.length) errors.push("records：必须至少包含一份档案");
  const ids = new Set();
  records.forEach((record, index) => {
    const label = `records[${index}]`;
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      errors.push(`${label}：必须是档案对象`);
      return;
    }
    for (const key of requiredFields) {
      if (!isText(record[key])) errors.push(`${label}.${key}：必须是非空文本`);
    }
    if ("lead" in record || "designer" in record) errors.push(`${label}：档案不能包含个人署名字段`);
    const expectedId = `X-${String(index + 1).padStart(3, "0")}`;
    if (record.id !== expectedId)
      errors.push(`${label}.id：应为 ${expectedId}，编号须按顺序保持稳定`);
    if (ids.has(record.id)) errors.push(`${label}.id：重复编号 ${record.id}`);
    ids.add(record.id);
    if (!categories.includes(record.category))
      errors.push(`${label}.category：未知分类 ${record.category}`);
    if (
      !Array.isArray(record.findings) ||
      record.findings.length === 0 ||
      !record.findings.every(isText)
    ) {
      errors.push(`${label}.findings：必须包含至少一条非空研究记录`);
    }
    if (record.abstractEn !== undefined && !isText(record.abstractEn)) {
      errors.push(`${label}.abstractEn：必须是非空英文摘要`);
    }
    if (record.findingsEn !== undefined && (
      !Array.isArray(record.findingsEn) ||
      record.findingsEn.length !== record.findings?.length ||
      !record.findingsEn.every(isText)
    )) {
      errors.push(`${label}.findingsEn：须与中文研究记录逐条对应`);
    }
    try {
      const url = new URL(record.source);
      if (!["https:", "http:"].includes(url.protocol)) throw new Error();
    } catch {
      errors.push(`${label}.source：必须是有效的 HTTP 或 HTTPS 链接`);
    }
  });
  for (const name of columns) {
    const count = records.filter((record) => record?.category === name).length;
    if (count < 1 || count > 20) {
      errors.push(`分类“${name}”：每列支持一至二十份档案`);
    }
  }
  if (errors.length)
    throw new Error(`档案数据校验失败：\n- ${errors.join("\n- ")}`);
  return content;
}

export async function loadContent() {
  return validateContent(
    JSON.parse(
      await fs.readFile(
        new URL("../content/archives.json", import.meta.url),
        "utf8",
      ),
    ),
  );
}

export function archiveText(r) {
  const period = registry.projects.find(project => project.id === r.projectId)?.period ?? "—";
  const english = r.abstractEn ? `\nABSTRACT\n${r.abstractEn}\n\nRESEARCH NOTES\n${(r.findingsEn ?? []).map((f, i) => `${i + 1}. ${f}`).join("\n")}\n` : '';
  return `\uFEFFalbert_z0413@hotmail.com · DESIGN ARCHIVE\nFILE ${r.id} / ${r.title}\n${r.en}\n\n科室：${r.department}\n项目时间：${period}\n访问范围：${r.clearance}\n\n${r.abstract}\n\n研究记录\n${r.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\n${english}\n完整项目：${r.source}\nalbert_z0413@hotmail.com · 独立产品设计 / 2026\n`;
}
