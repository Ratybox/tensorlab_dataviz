// src/app/page.js
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as d3 from "d3";

const DEMO_DATASETS = {
  "Transformation numérique": [
    { segment: "Industrie", year: 2020, adoption: 32, investissement: 14, satisfaction: 68 },
    { segment: "Santé", year: 2021, adoption: 38, investissement: 18, satisfaction: 75 },
    { segment: "Commerce", year: 2022, adoption: 44, investissement: 21, satisfaction: 71 },
    { segment: "Transport", year: 2023, adoption: 57, investissement: 25, satisfaction: 79 },
    { segment: "Finance", year: 2024, adoption: 73, investissement: 29, satisfaction: 86 },
    { segment: "Énergie", year: 2025, adoption: 66, investissement: 26, satisfaction: 83 }
  ],
  "Culture data": [
    { segment: "Direction", year: 2020, adoption: 48, investissement: 16, satisfaction: 72 },
    { segment: "Marketing", year: 2021, adoption: 52, investissement: 19, satisfaction: 77 },
    { segment: "Opérations", year: 2022, adoption: 62, investissement: 23, satisfaction: 81 },
    { segment: "RH", year: 2023, adoption: 58, investissement: 18, satisfaction: 74 },
    { segment: "Innovation", year: 2024, adoption: 71, investissement: 27, satisfaction: 88 },
    { segment: "Support", year: 2025, adoption: 55, investissement: 17, satisfaction: 70 }
  ],
  "Expérience client": [
    { segment: "Prospects", year: 2020, adoption: 28, investissement: 13, satisfaction: 64 },
    { segment: "Nouveaux clients", year: 2021, adoption: 41, investissement: 17, satisfaction: 73 },
    { segment: "Fidélisation", year: 2022, adoption: 59, investissement: 22, satisfaction: 82 },
    { segment: "Self-service", year: 2023, adoption: 65, investissement: 20, satisfaction: 78 },
    { segment: "Communautés", year: 2024, adoption: 54, investissement: 16, satisfaction: 76 },
    { segment: "Premium", year: 2025, adoption: 77, investissement: 28, satisfaction: 90 }
  ]
};

const CHART_SIZE = {
  width: 780,
  height: 360,
  margin: { top: 36, right: 28, bottom: 64, left: 64 }
};

const sanitizeNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// Tooltip component
const Tooltip = ({ x, y, content, visible }) => {
  if (!visible || !content) return null;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="fixed z-50 rounded-lg bg-slate-900/95 backdrop-blur-sm border border-slate-700 px-3 py-2 text-xs text-slate-100 shadow-2xl pointer-events-none"
      style={{ left: x + 10, top: y - 10 }}
    >
      {content}
    </motion.div>
  );
};

const createBarChart = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Histogramme du taux d'adoption par segment")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const x = d3.scaleBand().domain(data.map((d) => d.segment)).range([0, innerWidth]).padding(0.25);
  const adoptionMax = d3.max(data, (d) => d.adoption) ?? 0;
  const y = d3
    .scaleLinear()
    .domain([0, adoptionMax > 0 ? adoptionMax * 1.1 : 1])
    .nice()
    .range([innerHeight, 0]);

  const gradient = svg
    .append("defs")
    .append("linearGradient")
    .attr("id", "adoptionGradient")
    .attr("x1", "0%")
    .attr("x2", "0%")
    .attr("y1", "0%")
    .attr("y2", "100%");

  gradient.append("stop").attr("offset", "0%").attr("stop-color", "#2563eb");
  gradient.append("stop").attr("offset", "100%").attr("stop-color", "#38bdf8");

  content
    .append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .attr("transform", "rotate(-28)")
    .style("text-anchor", "end");

  content.append("g").call(d3.axisLeft(y).ticks(6).tickFormat((d) => `${d}%`));

  const bars = content
    .selectAll("rect")
    .data(data)
    .join("rect")
    .attr("x", (d) => x(d.segment) || 0)
    .attr("y", innerHeight)
    .attr("width", x.bandwidth())
    .attr("height", 0)
    .attr("rx", 8)
    .attr("fill", (d) => (highlight === d.segment ? "url(#adoptionGradient)" : "rgba(56, 189, 248, 0.6)"))
    .attr("stroke", (d) => (highlight === d.segment ? "#1d4ed8" : "#0ea5e9"))
    .attr("stroke-width", (d) => (highlight === d.segment ? 2.4 : 1))
    .style("cursor", "pointer")
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("opacity", 0.8);
      onHover(event, d, `${d.segment}: ${d.adoption}%`);
    })
    .on("mouseleave", function() {
      d3.select(this).attr("opacity", 1);
      onHover(null, null, null);
    });

  bars.transition()
    .duration(800)
    .ease(d3.easeCubicOut)
    .attr("y", (d) => y(d.adoption))
    .attr("height", (d) => innerHeight - y(d.adoption));

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Adoption des solutions par segment (%)");
};

const createLineChart = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Courbe d'investissement annuel")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const sorted = [...data].sort((a, b) => a.year - b.year);
  const years = sorted.map((d) => d.year);
  const rawXDomain = years.length > 0 ? d3.extent(years) : [0, 1];
  const [xMinRaw, xMaxRaw] = rawXDomain;
  const resolvedXDomain =
    xMinRaw == null || xMaxRaw == null
      ? [0, 1]
      : xMinRaw === xMaxRaw
      ? [xMinRaw, xMaxRaw + 1]
      : [xMinRaw, xMaxRaw];
  const investissementMax = d3.max(sorted, (d) => d.investissement) ?? 0;
  const x = d3.scaleLinear().domain(resolvedXDomain).range([0, innerWidth]);
  const y = d3
    .scaleLinear()
    .domain([0, investissementMax > 0 ? investissementMax * 1.15 : 1])
    .nice()
    .range([innerHeight, 0]);

  const area = d3
    .area()
    .x((d) => x(d.year))
    .y0(innerHeight)
    .y1((d) => y(d.investissement))
    .curve(d3.curveCatmullRom.alpha(0.5));

  const line = d3
    .line()
    .x((d) => x(d.year))
    .y((d) => y(d.investissement))
    .curve(d3.curveCatmullRom.alpha(0.5));

  const gradient = svg
    .append("defs")
    .append("linearGradient")
    .attr("id", "investGradient")
    .attr("x1", "0%")
    .attr("x2", "100%")
    .attr("y1", "0%")
    .attr("y2", "0%");

  gradient.append("stop").attr("offset", "0%").attr("stop-color", "#10b981");
  gradient.append("stop").attr("offset", "100%").attr("stop-color", "#34d399");

  content
    .append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).ticks(sorted.length).tickFormat(d3.format("d")));

  content.append("g").call(d3.axisLeft(y).ticks(6).tickFormat((d) => `${d} M€`));

  const areaPath = content
    .append("path")
    .datum(sorted)
    .attr("d", area)
    .attr("fill", "url(#investGradient)")
    .attr("opacity", 0.35);

  areaPath.attr("d", area.y0(innerHeight).y1(innerHeight))
    .transition()
    .duration(1000)
    .ease(d3.easeCubicOut)
    .attr("d", area);

  const linePath = content
    .append("path")
    .datum(sorted)
    .attr("d", line)
    .attr("fill", "none")
    .attr("stroke", "#0f766e")
    .attr("stroke-width", 3);

  const pathLength = linePath.node().getTotalLength();
  linePath
    .attr("stroke-dasharray", pathLength + " " + pathLength)
    .attr("stroke-dashoffset", pathLength)
    .transition()
    .duration(1200)
    .ease(d3.easeCubicOut)
    .attr("stroke-dashoffset", 0);

  const focusSegment = highlight ? sorted.find((d) => d.segment === highlight) : null;

  const circles = content
    .selectAll("circle")
    .data(sorted)
    .join("circle")
    .attr("cx", (d) => x(d.year))
    .attr("cy", (d) => y(d.investissement))
    .attr("r", 0)
    .attr("fill", (d) => (focusSegment && d.segment === focusSegment.segment ? "#047857" : "#22c55e"))
    .attr("stroke", "#064e3b")
    .attr("stroke-width", 1.5)
    .style("cursor", "pointer")
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("r", 8);
      onHover(event, d, `${d.segment}: ${d.investissement} M€ (${d.year})`);
    })
    .on("mouseleave", function(event, d) {
      d3.select(this).attr("r", (d) => (focusSegment && d.segment === focusSegment.segment ? 7.5 : 5));
      onHover(null, null, null);
    });

  circles.transition()
    .duration(600)
    .delay((d, i) => i * 100)
    .attr("r", (d) => (focusSegment && d.segment === focusSegment.segment ? 7.5 : 5));

  if (focusSegment) {
    svg
      .append("text")
      .attr("x", width - margin.right)
      .attr("y", margin.top)
      .attr("text-anchor", "end")
      .attr("class", "chart-annotation")
      .text(
        `${focusSegment.segment} • ${focusSegment.investissement.toFixed(1)} M€ investis en ${focusSegment.year}`
      );
  }

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Investissements annuels (M€)");
};

const createScatterPlot = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Dispersion adoption vs investissement")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const investissementMax = d3.max(data, (d) => d.investissement) ?? 0;
  const adoptionMax = d3.max(data, (d) => d.adoption) ?? 0;
  const x = d3
    .scaleLinear()
    .domain([0, investissementMax > 0 ? investissementMax * 1.2 : 1])
    .nice()
    .range([0, innerWidth]);
  const y = d3
    .scaleLinear()
    .domain([0, adoptionMax > 0 ? adoptionMax * 1.1 : 1])
    .nice()
    .range([innerHeight, 0]);

  content
    .append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).ticks(6).tickFormat((d) => `${d} M€`));

  content.append("g").call(d3.axisLeft(y).ticks(6).tickFormat((d) => `${d}%`));

  const satisfactionExtent = d3.extent(data, (d) => d.satisfaction);
  const satMin =
    satisfactionExtent[0] == null
      ? 0
      : satisfactionExtent[0] === satisfactionExtent[1]
      ? satisfactionExtent[0] - 1
      : satisfactionExtent[0];
  const satMax =
    satisfactionExtent[1] == null
      ? 100
      : satisfactionExtent[0] === satisfactionExtent[1]
      ? satisfactionExtent[1] + 1
      : satisfactionExtent[1];
  const color = d3
    .scaleSequential()
    .domain([satMin, satMax])
    .interpolator(d3.interpolateWarm);

  const circles = content
    .append("g")
    .selectAll("circle")
    .data(data)
    .join("circle")
    .attr("cx", (d) => x(d.investissement))
    .attr("cy", (d) => y(d.adoption))
    .attr("r", 0)
    .attr("fill", (d) => color(d.satisfaction))
    .attr("opacity", (d) => (highlight && highlight !== d.segment ? 0.45 : 0.85))
    .attr("stroke", (d) => (highlight === d.segment ? "#7c3aed" : "white"))
    .attr("stroke-width", 2)
    .style("cursor", "pointer")
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("r", 14).attr("opacity", 1);
      onHover(event, d, `${d.segment}\nAdoption: ${d.adoption}%\nInvestissement: ${d.investissement} M€\nSatisfaction: ${d.satisfaction}%`);
    })
    .on("mouseleave", function(event, d) {
      d3.select(this).attr("r", (highlight === d.segment ? 12 : 8));
      onHover(null, null, null);
    });

  circles.transition()
    .duration(600)
    .delay((d, i) => i * 80)
    .attr("r", (d) => (highlight === d.segment ? 12 : 8));

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Corrélation adoption vs investissement");
};

const createRadialGauge = (container, data, highlight, onHover) => {
  const width = 360;
  const height = 360;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Jauge de satisfaction moyenne")
    .classed("chart-surface", true);

  const centerX = width / 2;
  const centerY = height / 2 + 24;
  const radius = 120;
  const thickness = 30;
  const max = 100;
  const highlighted = highlight ? data.find((d) => d.segment === highlight) : null;
  const average = d3.mean(data, (d) => d.satisfaction) || 0;
  const value = highlighted ? highlighted.satisfaction : average;

  const backgroundArc = d3
    .arc()
    .innerRadius(radius - thickness)
    .outerRadius(radius)
    .startAngle(-Math.PI / 2)
    .endAngle(Math.PI / 2);

  const valueArc = d3
    .arc()
    .innerRadius(radius - thickness)
    .outerRadius(radius)
    .startAngle(-Math.PI / 2)
    .endAngle((value / max) * Math.PI - Math.PI / 2);

  svg
    .append("path")
    .attr("d", backgroundArc)
    .attr("transform", `translate(${centerX},${centerY})`)
    .attr("fill", "rgba(148, 163, 184, 0.25)");

  const gaugePath = svg
    .append("path")
    .attr("d", valueArc)
    .attr("transform", `translate(${centerX},${centerY})`)
    .attr("fill", highlighted ? "#7c3aed" : "#ec4899")
    .attr("opacity", 0.9)
    .style("cursor", "pointer")
    .on("mouseenter", function() {
      d3.select(this).attr("opacity", 1);
      onHover(null, highlighted || { satisfaction: average }, `Satisfaction: ${value.toFixed(1)}%`);
    })
    .on("mouseleave", function() {
      d3.select(this).attr("opacity", 0.9);
      onHover(null, null, null);
    });

  const startAngle = -Math.PI / 2;
  const endAngle = startAngle;
  gaugePath
    .attr("d", d3.arc().innerRadius(radius - thickness).outerRadius(radius).startAngle(startAngle).endAngle(endAngle))
    .transition()
    .duration(1500)
    .ease(d3.easeElasticOut)
    .attr("d", valueArc);

  const ticks = d3.range(0, max + 1, 10);
  const tickAngles = ticks.map((t) => ((t / max) * Math.PI - Math.PI / 2));

  svg
    .append("g")
    .attr("transform", `translate(${centerX},${centerY})`)
    .selectAll("line")
    .data(tickAngles)
    .join("line")
    .attr("x1", (d) => Math.cos(d) * (radius - thickness))
    .attr("y1", (d) => Math.sin(d) * (radius - thickness))
    .attr("x2", (d) => Math.cos(d) * (radius - thickness - 12))
    .attr("y2", (d) => Math.sin(d) * (radius - thickness - 12))
    .attr("stroke", "rgba(148, 163, 184, 0.6)")
    .attr("stroke-width", 1.2);

  const valueText = svg
    .append("text")
    .attr("x", centerX)
    .attr("y", centerY - 12)
    .attr("text-anchor", "middle")
    .attr("class", "gauge-value")
    .text("0 %");

  valueText.transition()
    .duration(1500)
    .ease(d3.easeElasticOut)
    .tween("text", function() {
      const i = d3.interpolate(0, value);
      return function(t) {
        d3.select(this).text(`${i(t).toFixed(1)} %`);
      };
    });

  svg
    .append("text")
    .attr("x", centerX)
    .attr("y", centerY + 24)
    .attr("text-anchor", "middle")
    .attr("class", "gauge-caption")
    .text(highlighted ? highlighted.segment : "Moyenne globale");

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", 40)
    .attr("text-anchor", "middle")
    .attr("class", "chart-title")
    .text("Satisfaction des utilisateurs");
};

const createHeatmap = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Carte de chaleur des métriques")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const metrics = ["adoption", "investissement", "satisfaction"];
  const segments = data.map((d) => d.segment);
  
  const cellWidth = innerWidth / metrics.length;
  const cellHeight = innerHeight / segments.length;

  const allValues = data.flatMap((d) => [d.adoption, d.investissement, d.satisfaction]);
  const valueExtent = d3.extent(allValues);
  const colorScale = d3.scaleSequential(d3.interpolateViridis)
    .domain([valueExtent[0] || 0, valueExtent[1] || 100]);

  const xScale = d3.scaleBand()
    .domain(metrics)
    .range([0, innerWidth])
    .padding(0.1);

  const yScale = d3.scaleBand()
    .domain(segments)
    .range([0, innerHeight])
    .padding(0.1);

  metrics.forEach((metric, i) => {
    segments.forEach((segment, j) => {
      const d = data.find((item) => item.segment === segment);
      const value = d[metric];
      const isHighlighted = highlight === segment;

      const cell = content
        .append("rect")
        .attr("x", xScale(metric))
        .attr("y", yScale(segment))
        .attr("width", xScale.bandwidth())
        .attr("height", yScale.bandwidth())
        .attr("fill", colorScale(value))
        .attr("opacity", isHighlighted ? 1 : 0.7)
        .attr("stroke", isHighlighted ? "#fbbf24" : "rgba(255,255,255,0.2)")
        .attr("stroke-width", isHighlighted ? 2 : 1)
        .attr("rx", 4)
        .style("cursor", "pointer")
        .on("mouseenter", function(event) {
          d3.select(this).attr("opacity", 1).attr("stroke-width", 3);
          onHover(event, d, `${segment} - ${metric}: ${value}${metric === "investissement" ? " M€" : "%"}`);
        })
        .on("mouseleave", function() {
          d3.select(this).attr("opacity", isHighlighted ? 1 : 0.7).attr("stroke-width", isHighlighted ? 2 : 1);
          onHover(null, null, null);
        });

      cell.attr("width", 0)
        .attr("height", 0)
        .transition()
        .delay((i * segments.length + j) * 30)
        .duration(400)
        .attr("width", xScale.bandwidth())
        .attr("height", yScale.bandwidth());

      content
        .append("text")
        .attr("x", xScale(metric) + xScale.bandwidth() / 2)
        .attr("y", yScale(segment) + yScale.bandwidth() / 2)
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "middle")
        .attr("fill", value > (valueExtent[0] + valueExtent[1]) / 2 ? "#fff" : "#000")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .text(value.toFixed(metric === "investissement" ? 0 : 0));
    });
  });

  content
    .append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(xScale))
    .selectAll("text")
    .style("text-transform", "capitalize")
    .style("font-size", "11px");

  content
    .append("g")
    .call(d3.axisLeft(yScale))
    .selectAll("text")
    .style("font-size", "11px");

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Carte de chaleur des métriques");
};

const createTreemap = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Treemap de répartition")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const root = d3.hierarchy({ children: data })
    .sum((d) => d.adoption + d.investissement + d.satisfaction);

  d3.treemap()
    .size([innerWidth, innerHeight])
    .padding(2)(root);

  const colorScale = d3.scaleOrdinal(d3.schemeCategory10);

  const cells = content
    .selectAll("g")
    .data(root.leaves())
    .join("g")
    .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

  cells
    .append("rect")
    .attr("width", (d) => d.x1 - d.x0)
    .attr("height", (d) => d.y1 - d.y0)
    .attr("fill", (d) => {
      const isHighlighted = highlight === d.data.segment;
      return isHighlighted ? "#7c3aed" : colorScale(d.data.segment);
    })
    .attr("opacity", (d) => (highlight && highlight !== d.data.segment ? 0.4 : 0.8))
    .attr("stroke", "#1e293b")
    .attr("stroke-width", 1.5)
    .attr("rx", 4)
    .style("cursor", "pointer")
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("opacity", 1).attr("stroke-width", 3);
      onHover(event, d.data, `${d.data.segment}\nTotal: ${(d.data.adoption + d.data.investissement + d.data.satisfaction).toFixed(0)}`);
    })
    .on("mouseleave", function(event, d) {
      d3.select(this).attr("opacity", (highlight === d.data.segment ? 0.8 : 0.8)).attr("stroke-width", 1.5);
      onHover(null, null, null);
    });

  cells
    .append("text")
    .attr("x", (d) => (d.x1 - d.x0) / 2)
    .attr("y", (d) => (d.y1 - d.y0) / 2 - 5)
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .attr("fill", "#fff")
    .attr("font-size", (d) => Math.min(14, (d.x1 - d.x0) / 8))
    .attr("font-weight", "600")
    .text((d) => d.data.segment);

  cells
    .append("text")
    .attr("x", (d) => (d.x1 - d.x0) / 2)
    .attr("y", (d) => (d.y1 - d.y0) / 2 + 12)
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .attr("fill", "rgba(255,255,255,0.8)")
    .attr("font-size", (d) => Math.min(11, (d.x1 - d.x0) / 10))
    .text((d) => `A:${d.data.adoption}%`);

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Treemap de répartition par segment");
};

const createPieChart = (container, data, highlight, onHover) => {
  const width = 360;
  const height = 360;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Graphique en secteurs")
    .classed("chart-surface", true);

  const radius = Math.min(width, height) / 2 - 40;
  const centerX = width / 2;
  const centerY = height / 2;

  const pie = d3.pie()
    .value((d) => d.adoption)
    .sort(null)
    .padAngle(0.02);

  const arc = d3.arc()
    .innerRadius(radius * 0.5)
    .outerRadius(radius);

  const colorScale = d3.scaleOrdinal(d3.schemeCategory10);

  const arcs = svg
    .append("g")
    .attr("transform", `translate(${centerX},${centerY})`)
    .selectAll("g")
    .data(pie(data))
    .join("g");

  const paths = arcs
    .append("path")
    .attr("fill", (d) => {
      const isHighlighted = highlight === d.data.segment;
      return isHighlighted ? "#7c3aed" : colorScale(d.data.segment);
    })
    .attr("opacity", (d) => (highlight && highlight !== d.data.segment ? 0.4 : 0.9))
    .attr("stroke", "#1e293b")
    .attr("stroke-width", 2)
    .style("cursor", "pointer")
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("opacity", 1);
      d3.select(this.parentNode).raise();
      onHover(event, d.data, `${d.data.segment}: ${d.data.adoption}%`);
    })
    .on("mouseleave", function(event, d) {
      d3.select(this).attr("opacity", (highlight === d.data.segment ? 0.9 : 0.9));
      onHover(null, null, null);
    });

  const arcTween = (d) => {
    const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
    return (t) => arc(i(t));
  };

  paths
    .transition()
    .duration(800)
    .attrTween("d", arcTween);

  arcs
    .append("text")
    .attr("transform", (d) => {
      const [x, y] = arc.centroid(d);
      return `translate(${x},${y})`;
    })
    .attr("text-anchor", "middle")
    .attr("fill", "#fff")
    .attr("font-size", "12px")
    .attr("font-weight", "600")
    .text((d) => d.data.segment.substring(0, 8));

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", 40)
    .attr("text-anchor", "middle")
    .attr("class", "chart-title")
    .text("Répartition de l'adoption (%)");
};

const createForceGraph = (container, data, highlight, onHover) => {
  const { width, height, margin } = CHART_SIZE;
  d3.select(container).selectAll("*").remove();
  
  const svg = d3
    .select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("role", "img")
    .attr("aria-label", "Graphe de force")
    .classed("chart-surface", true);

  const content = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const nodes = data.map((d, i) => ({
    id: d.segment,
    ...d,
    x: innerWidth / 2 + Math.cos((i / data.length) * Math.PI * 2) * 100,
    y: innerHeight / 2 + Math.sin((i / data.length) * Math.PI * 2) * 100
  }));

  const links = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    links.push({ source: nodes[i], target: nodes[i + 1] });
  }
  if (nodes.length > 2) {
    links.push({ source: nodes[nodes.length - 1], target: nodes[0] });
  }

  const simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id((d) => d.id).distance(80))
    .force("charge", d3.forceManyBody().strength(-200))
    .force("center", d3.forceCenter(innerWidth / 2, innerHeight / 2))
    .force("collision", d3.forceCollide().radius(30));

  const link = content
    .append("g")
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("stroke", "#475569")
    .attr("stroke-opacity", 0.4)
    .attr("stroke-width", 2);

  const node = content
    .append("g")
    .selectAll("circle")
    .data(nodes)
    .join("circle")
    .attr("r", (d) => Math.sqrt(d.adoption) * 2)
    .attr("fill", (d) => (highlight === d.segment ? "#7c3aed" : "#3b82f6"))
    .attr("opacity", (d) => (highlight && highlight !== d.segment ? 0.3 : 0.8))
    .attr("stroke", "#fff")
    .attr("stroke-width", 2)
    .style("cursor", "pointer")
    .call(d3.drag()
      .on("start", dragstarted)
      .on("drag", dragged)
      .on("end", dragended))
    .on("mouseenter", function(event, d) {
      d3.select(this).attr("r", Math.sqrt(d.adoption) * 2.5).attr("opacity", 1);
      onHover(event, d, `${d.segment}\nAdoption: ${d.adoption}%`);
    })
    .on("mouseleave", function(event, d) {
      d3.select(this).attr("r", Math.sqrt(d.adoption) * 2);
      onHover(null, null, null);
    });

  const labels = content
    .append("g")
    .selectAll("text")
    .data(nodes)
    .join("text")
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .attr("fill", "#e2e8f0")
    .attr("font-size", "11px")
    .attr("font-weight", "600")
    .text((d) => d.segment.substring(0, 10));

  simulation.on("tick", () => {
    link
      .attr("x1", (d) => d.source.x)
      .attr("y1", (d) => d.source.y)
      .attr("x2", (d) => d.target.x)
      .attr("y2", (d) => d.target.y);

    node
      .attr("cx", (d) => d.x)
      .attr("cy", (d) => d.y);

    labels
      .attr("x", (d) => d.x)
      .attr("y", (d) => d.y + 25);
  });

  function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
  }

  function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
  }

  function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
  }

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top * 0.6)
    .attr("class", "chart-title")
    .text("Graphe de force - Relations entre segments");
};

const VisualisationPage = () => {
  const [datasetKey, setDatasetKey] = useState("Transformation numérique");
  const [data, setData] = useState(DEMO_DATASETS["Transformation numérique"]);
  const [highlightedSegment, setHighlightedSegment] = useState(null);
  const [tooltip, setTooltip] = useState({ x: 0, y: 0, content: null, visible: false });

  const barRef = useRef(null);
  const lineRef = useRef(null);
  const scatterRef = useRef(null);
  const gaugeRef = useRef(null);
  const heatmapRef = useRef(null);
  const treemapRef = useRef(null);
  const pieRef = useRef(null);
  const forceRef = useRef(null);

  const handleHover = (event, data, content) => {
    if (event && content) {
      setTooltip({
        x: event.pageX,
        y: event.pageY,
        content,
        visible: true
      });
    } else {
      setTooltip({ ...tooltip, visible: false });
    }
  };

  useEffect(() => {
    const refs = [barRef, lineRef, scatterRef, gaugeRef, heatmapRef, treemapRef, pieRef, forceRef];
    refs.forEach((ref) => {
      if (ref.current) {
        d3.select(ref.current).selectAll("*").remove();
      }
    });

    if (barRef.current) {
      createBarChart(barRef.current, data, highlightedSegment, handleHover);
    }
    if (lineRef.current) {
      createLineChart(lineRef.current, data, highlightedSegment, handleHover);
    }
    if (scatterRef.current) {
      createScatterPlot(scatterRef.current, data, highlightedSegment, handleHover);
    }
    if (gaugeRef.current) {
      createRadialGauge(gaugeRef.current, data, highlightedSegment, handleHover);
    }
    if (heatmapRef.current) {
      createHeatmap(heatmapRef.current, data, highlightedSegment, handleHover);
    }
    if (treemapRef.current) {
      createTreemap(treemapRef.current, data, highlightedSegment, handleHover);
    }
    if (pieRef.current) {
      createPieChart(pieRef.current, data, highlightedSegment, handleHover);
    }
    if (forceRef.current) {
      createForceGraph(forceRef.current, data, highlightedSegment, handleHover);
    }
  }, [data, highlightedSegment]);

  const moyenneAdoption = useMemo(() => d3.mean(data, (d) => d.adoption) ?? 0, [data]);
  const moyenneInvestissement = useMemo(
    () => d3.mean(data, (d) => d.investissement) ?? 0,
    [data]
  );
  const moyenneSatisfaction = useMemo(() => d3.mean(data, (d) => d.satisfaction) ?? 0, [data]);

  const handleDatasetChange = (key) => {
    setDatasetKey(key);
    setData(DEMO_DATASETS[key].map((entry) => ({ ...entry })));
    setHighlightedSegment(null);
  };

  const handleCellChange = (index, key, value) => {
    setData((previous) => {
      const next = [...previous];
      const updated = { ...next[index] };
      if (key === "segment") {
        updated.segment = value;
      } else {
        updated[key] = sanitizeNumber(value, updated[key]);
      }
      next[index] = updated;
      return next;
    });
  };

  const handleAddRow = () => {
    setData((previous) => [
      ...previous,
      {
        segment: `Nouveau segment ${previous.length + 1}`,
        year: previous[previous.length - 1]?.year
          ? previous[previous.length - 1].year + 1
          : new Date().getFullYear(),
        adoption: 50,
        investissement: 20,
        satisfaction: 75
      }
    ]);
  };

  const handleRemoveRow = (index) => {
    setData((previous) => previous.filter((_, idx) => idx !== index));
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };

  return (
    <motion.main
      className="min-h-screen w-full bg-slate-950 text-slate-100 pb-24"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <AnimatePresence>
        {tooltip.visible && (
          <Tooltip
            x={tooltip.x}
            y={tooltip.y}
            content={tooltip.content}
            visible={tooltip.visible}
          />
        )}
      </AnimatePresence>

      <motion.div className="relative overflow-hidden" variants={itemVariants}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.35),_transparent_60%),radial-gradient(circle_at_bottom,_rgba(14,165,233,0.25),_transparent_55%)]" />
        <section className="relative max-w-7xl mx-auto px-6 pt-24 pb-16">
          <motion.span
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-1 text-xs uppercase tracking-[0.28em] text-slate-300"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Module · Visualisation de données
          </motion.span>
          <motion.h1
            className="mt-6 text-4xl md:text-5xl font-semibold leading-tight text-slate-50 drop-shadow-sm"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Exposé démonstratif : un panorama interactif de la visualisation D3.js
          </motion.h1>
          <motion.p
            className="mt-6 max-w-3xl text-lg text-slate-300"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Explorez en direct les visualisations clés de D3.js pour raconter une histoire avec les
            données. Ajustez les jeux de données, comparez scénarios et découvrez l&apos;impact des
            interactions sur la compréhension.
          </motion.p>
          <motion.div
            className="mt-8 flex flex-wrap items-center gap-4"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <label className="flex flex-col text-sm text-slate-400">
              Jeu de données démonstratif
              <motion.select
                value={datasetKey}
                onChange={(event) => handleDatasetChange(event.target.value)}
                className="mt-1 w-64 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-slate-100 shadow-lg shadow-slate-950/50 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/40"
                whileHover={{ scale: 1.02 }}
                whileFocus={{ scale: 1.02 }}
              >
                {Object.keys(DEMO_DATASETS).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </motion.select>
            </label>
            <div className="flex items-center gap-8 text-sm text-slate-300">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">Adoption moyenne</p>
                <p className="text-lg font-semibold text-indigo-300">{moyenneAdoption.toFixed(1)}%</p>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.7 }}
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">Investissement moyen</p>
                <p className="text-lg font-semibold text-teal-300">
                  {moyenneInvestissement.toFixed(1)} M€
                </p>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  Satisfaction moyenne
                </p>
                <p className="text-lg font-semibold text-pink-300">
                  {moyenneSatisfaction.toFixed(1)}%
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>
      </motion.div>

      <motion.section
        className="relative z-10 max-w-7xl mx-auto px-6 mt-8"
        variants={itemVariants}
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <motion.div
            ref={barRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={lineRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={scatterRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={gaugeRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur flex items-center justify-center"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={heatmapRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={treemapRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={pieRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur flex items-center justify-center"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            ref={forceRef}
            className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-2xl shadow-slate-950/50 backdrop-blur"
            whileHover={{ scale: 1.01, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)" }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </motion.section>

      <motion.section
        className="relative z-10 max-w-7xl mx-auto mt-16 px-6"
        variants={itemVariants}
      >
        <motion.div
          className="rounded-3xl border border-slate-800/60 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/50 backdrop-blur"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-100">
                Table de paramétrage des données
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Modifiez les valeurs pour observer l&apos;impact instantané sur les visualisations.
                Survolez une ligne pour focaliser un segment dans tous les graphiques.
              </p>
            </div>
            <motion.div className="flex gap-3">
              <motion.button
                type="button"
                onClick={handleAddRow}
                className="rounded-lg border border-indigo-500/40 bg-indigo-500/20 px-4 py-2 text-sm font-medium text-indigo-200 transition hover:bg-indigo-500/30"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Ajouter un segment
              </motion.button>
            </motion.div>
          </div>
          <div className="mt-6 overflow-x-auto">
            <motion.table
              className="min-w-full divide-y divide-slate-800/80 text-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-3">Segment</th>
                  <th className="px-4 py-3">Année</th>
                  <th className="px-4 py-3">Adoption (%)</th>
                  <th className="px-4 py-3">Investissement (M€)</th>
                  <th className="px-4 py-3">Satisfaction (%)</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <AnimatePresence>
                  {data.map((row, index) => (
                    <motion.tr
                      key={`${row.segment}-${index}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3 }}
                      className={`transition ${
                        highlightedSegment === row.segment ? "bg-indigo-500/10" : "hover:bg-slate-800/40"
                      }`}
                      onMouseEnter={() => setHighlightedSegment(row.segment)}
                      onMouseLeave={() => setHighlightedSegment(null)}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={row.segment}
                          onChange={(event) => handleCellChange(index, "segment", event.target.value)}
                          className="w-full rounded-lg border border-transparent bg-slate-950/60 px-3 py-2 text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-slate-950/80"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={row.year}
                          onChange={(event) => handleCellChange(index, "year", event.target.value)}
                          className="w-full rounded-lg border border-transparent bg-slate-950/60 px-3 py-2 text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-slate-950/80"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={row.adoption}
                          onChange={(event) => handleCellChange(index, "adoption", event.target.value)}
                          className="w-full rounded-lg border border-transparent bg-slate-950/60 px-3 py-2 text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-slate-950/80"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={row.investissement}
                          onChange={(event) =>
                            handleCellChange(index, "investissement", event.target.value)
                          }
                          className="w-full rounded-lg border border-transparent bg-slate-950/60 px-3 py-2 text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-slate-950/80"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={row.satisfaction}
                          onChange={(event) =>
                            handleCellChange(index, "satisfaction", event.target.value)
                          }
                          className="w-full rounded-lg border border-transparent bg-slate-950/60 px-3 py-2 text-slate-100 outline-none transition focus:border-indigo-400 focus:bg-slate-950/80"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <motion.button
                          type="button"
                          onClick={() => handleRemoveRow(index)}
                          className="rounded-lg border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-400/60 hover:text-rose-300"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          Retirer
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </motion.table>
          </div>
        </motion.div>
      </motion.section>
    </motion.main>
  );
};

export default VisualisationPage;
