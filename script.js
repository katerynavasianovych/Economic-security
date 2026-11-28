"use strict";

const metrics = {
  growth: { column: 2, title: "Реальне зростання ВВП", unit: "% до попереднього року", suffix: "%", ticks: [-2, -1, 0, 1, 2] },
  gdp: { column: 1, title: "Номінальний ВВП", unit: "млрд євро в поточних цінах", suffix: " млрд євро", ticks: [260, 265, 270, 275, 280, 285] },
  inflation: { column: 3, title: "Середньорічна інфляція за ГІСЦ", unit: "%", suffix: "%", ticks: [0, 2, 4, 6, 8] },
  unemployment: { column: 4, title: "Рівень безробіття", unit: "% робочої сили віком 15–74 роки", suffix: "%", ticks: [0, 3, 6, 9, 12] },
  debt: { column: 5, title: "Валовий державний борг", unit: "% ВВП", suffix: "% ВВП", ticks: [0, 20, 40, 60, 80, 100], benchmark: 60 },
  deficit: { column: 6, title: "Дефіцит сектору загального державного управління", unit: "% ВВП", suffix: "% ВВП", ticks: [0, 1, 2, 3, 4, 5], benchmark: 3 },
};

const card = document.getElementById("chart-card");
const canvas = document.getElementById("chart");
const context = canvas.getContext("2d");
const title = document.getElementById("chart-title");
const unit = document.getElementById("chart-unit");
const caption = document.getElementById("chart-caption");
const buttons = card.querySelectorAll("[data-metric]");
const records = Array.from(document.querySelectorAll("#annual-data tbody tr"), (row) =>
  Array.from(row.cells, (cell) => cell.textContent.trim().replace("*", ""))
);
const number = new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
let activeMetric = "growth";

function pointsFor(metric) {
  return records.map((record) => ({
    year: record[0],
    value: Number(record[metric.column].replace(",", ".").replace("−", "-")),
  }));
}

function drawChart() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;

  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const metric = metrics[activeMetric];
  const left = width < 420 ? 34 : 45;
  const right = width - 12;
  const top = 32;
  const bottom = height - 29;
  const min = metric.ticks[0];
  const max = metric.ticks[metric.ticks.length - 1];
  const y = (value) => bottom - ((value - min) / (max - min)) * (bottom - top);
  const step = (right - left) / records.length;
  const points = pointsFor(metric).map((point, index) => ({
    ...point,
    x: left + (index + 0.5) * step,
    y: y(point.value),
  }));

  context.lineWidth = 1;
  context.font = "12px system-ui";
  context.textBaseline = "middle";
  context.textAlign = "right";
  for (const tick of metric.ticks) {
    const lineY = y(tick);
    context.strokeStyle = tick === 0 ? "#a89bb5" : "#e7e0ec";
    context.beginPath();
    context.moveTo(left, lineY);
    context.lineTo(right, lineY);
    context.stroke();
    context.fillStyle = "#5e536a";
    context.fillText(String(tick).replace("-", "−"), left - 7, lineY);
  }

  if (metric.benchmark !== undefined) {
    const lineY = y(metric.benchmark);
    context.strokeStyle = "#9a491f";
    context.setLineDash([5, 4]);
    context.beginPath();
    context.moveTo(left, lineY);
    context.lineTo(right, lineY);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#8b361c";
    context.fillText(`Поріг ЄС · ${metric.benchmark}% ВВП`, right - 3, lineY + 13);
  }

  const area = context.createLinearGradient(0, top, 0, bottom);
  area.addColorStop(0, "rgba(154, 113, 192, 0.27)");
  area.addColorStop(1, "rgba(154, 113, 192, 0.03)");
  const baseline = y(Math.max(0, min));
  context.beginPath();
  context.moveTo(points[0].x, baseline);
  for (const point of points) context.lineTo(point.x, point.y);
  context.lineTo(points[points.length - 1].x, baseline);
  context.closePath();
  context.fillStyle = area;
  context.fill();

  context.strokeStyle = "#734ca0";
  context.lineWidth = 3;
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.stroke();
  context.textAlign = "center";

  for (const point of points) {
    context.fillStyle = "#fcf9fe";
    context.strokeStyle = "#734ca0";
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(point.x, point.y, 5, 0, 2 * Math.PI);
    context.fill();
    context.stroke();

    context.fillStyle = "#2a2034";
    context.font = "600 13px system-ui";
    context.fillText(number.format(point.value).replace("-", "−"), point.x, point.y - 14);

    context.fillStyle = "#5e536a";
    context.font = "12px system-ui";
    context.fillText(point.year, point.x, bottom + 17);
  }
}

function showMetric(key) {
  activeMetric = key;
  const metric = metrics[key];
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.metric === key));

  title.textContent = metric.title;
  unit.textContent = metric.unit;
  const summary = pointsFor(metric)
    .map(({ year, value }) => `${year} — ${number.format(value).replace("-", "−")}${metric.suffix}`)
    .join(" · ");
  const benchmark = metric.benchmark === undefined ? "" : ` Поріг ЄС — ${metric.benchmark}% ВВП.`;
  caption.textContent = summary + "." + benchmark;
  canvas.setAttribute("aria-label", `${metric.title}. ${caption.textContent}`);
  drawChart();
}

if (context) {
  card.hidden = false;
  for (const button of buttons) button.addEventListener("click", () => showMetric(button.dataset.metric));
  showMetric(activeMetric);
  new ResizeObserver(drawChart).observe(canvas);
}
