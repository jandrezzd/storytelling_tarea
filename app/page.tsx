"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Menu, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

interface SalesData {
  ORDERNUMBER: string;
  QUANTITYORDERED: number;
  PRICEEACH: number;
  SALES: number;
  ORDERDATE: string;
  STATUS: string;
  YEAR_ID: number;
  MONTH_ID: number;
  QTR_ID: number;
  PRODUCTLINE: string;
  CUSTOMERNAME: string;
  COUNTRY: string;
  TERRITORY: string;
  DEALSIZE: string;
}

// Mapeo de países a regiones
const countryToRegion: { [key: string]: string } = {
  // EMEA (Europa, Medio Oriente y África)
  France: "EMEA",
  Germany: "EMEA",
  Denmark: "EMEA",
  Belgium: "EMEA",
  Switzerland: "EMEA",
  Sweden: "EMEA",
  Austria: "EMEA",
  Finland: "EMEA",
  UK: "EMEA",
  Ireland: "EMEA",
  Spain: "EMEA",
  Italy: "EMEA",
  Norway: "EMEA",

  // APAC (Asia-Pacífico)
  Australia: "APAC",
  Japan: "APAC",
  Philippines: "APAC",
  Singapore: "APAC",
  "New Zealand": "APAC",

  // NA (América del Norte)
  USA: "NA",
  Canada: "NA",
};

// Mapeo de nombres de países para el mapa mundial
const countryNameMapping: { [key: string]: string } = {
  USA: "United States of America",
  UK: "United Kingdom",
  "New Zealand": "New Zealand",
};

const regionColors = {
  EMEA: "#3b82f6",
  APAC: "#10b981",
  NA: "#f59e0b",
};

export default function VisualizacionHistoriaVentas() {
  const [data, setData] = useState<SalesData[]>([]);
  const [filteredData, setFilteredData] = useState<SalesData[]>([]);
  const [currentSection, setCurrentSection] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedQuarter, setSelectedQuarter] = useState<string>("all");
  const [showNavigation, setShowNavigation] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Estados para filtros interactivos
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [selectedDealSize, setSelectedDealSize] = useState<string | null>(null);
  const [sectionVisibility, setSectionVisibility] = useState<{
    [key: number]: boolean;
  }>({});

  // Referencia para tooltips
  const tooltipRef = useRef<d3.Selection<
    HTMLDivElement,
    unknown,
    HTMLElement,
    any
  > | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const chartRefs = {
    timeline: useRef<HTMLDivElement>(null),
    products: useRef<HTMLDivElement>(null),
    geography: useRef<HTMLDivElement>(null),
    customers: useRef<HTMLDivElement>(null),
    ribbon: useRef<HTMLDivElement>(null),
    sankey: useRef<HTMLDivElement>(null),
    temporal: useRef<HTMLDivElement>(null),
  };

  // Evitar hidratación
  useEffect(() => {
    setMounted(true);
  }, []);

  // Limpiar tooltips al cambiar de sección o hacer scroll
  useEffect(() => {
    const hideTooltips = () => {
      if (tooltipRef.current) {
        tooltipRef.current.style("opacity", "0");
      }
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", hideTooltips);
      return () => container.removeEventListener("scroll", hideTooltips);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const fetchData = async () => {
      try {
        const response = await fetch(
          "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sales_data_sample-7TWck6LSEp7j7PWR2jkbpBzQfwSC53.csv"
        );
        const csvText = await response.text();
        const parsedData = d3.csvParse(csvText, (d: any) => ({
          ...d,
          QUANTITYORDERED: +d.QUANTITYORDERED,
          PRICEEACH: +d.PRICEEACH,
          SALES: +d.SALES,
          YEAR_ID: +d.YEAR_ID,
          MONTH_ID: +d.MONTH_ID,
          QTR_ID: +d.QTR_ID,
          ORDERDATE: new Date(d.ORDERDATE),
        })) as SalesData[];

        setData(parsedData);
        setFilteredData(parsedData);
        setLoading(false);
      } catch (error) {
        console.error("Error al obtener datos:", error);
        setLoading(false);
      }
    };

    fetchData();
  }, [mounted]);

  // Filtrar datos basado en año y trimestre seleccionados
  useEffect(() => {
    if (!mounted) return;

    let filtered = data;

    if (selectedYear !== "all") {
      filtered = filtered.filter((d) => d.YEAR_ID.toString() === selectedYear);
    }

    if (selectedQuarter !== "all") {
      filtered = filtered.filter(
        (d) => d.QTR_ID.toString() === selectedQuarter
      );
    }

    setFilteredData(filtered);
  }, [data, selectedYear, selectedQuarter, mounted]);

  useEffect(() => {
    if (!mounted || filteredData.length === 0) return;

    const handleScroll = () => {
      if (!scrollContainerRef.current) return;

      const scrollTop = scrollContainerRef.current.scrollTop;
      const windowHeight = scrollContainerRef.current.clientHeight;
      const section = Math.floor(scrollTop / windowHeight);

      // Ocultar tooltips al hacer scroll
      if (tooltipRef.current) {
        tooltipRef.current.style("opacity", "0");
      }

      // Actualizar visibilidad de secciones con animaciones
      const newVisibility: { [key: number]: boolean } = {};
      for (let i = 0; i <= 7; i++) {
        const sectionStart = i * windowHeight;
        const sectionEnd = (i + 1) * windowHeight;
        const isVisible =
          scrollTop + windowHeight > sectionStart && scrollTop < sectionEnd;
        newVisibility[i] = isVisible;
      }
      setSectionVisibility(newVisibility);

      if (section !== currentSection) {
        setCurrentSection(section);
      }
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll);
      // Inicializar visibilidad
      handleScroll();
      return () => container.removeEventListener("scroll", handleScroll);
    }
  }, [filteredData, currentSection, mounted]);

  useEffect(() => {
    if (!mounted || filteredData.length === 0) return;

    // Agregar delay para animaciones de entrada
    const timer = setTimeout(() => {
      try {
        switch (currentSection) {
          case 1:
            createTimelineChart();
            break;
          case 2:
            createProductChart();
            break;
          case 3:
            createGeographyMap();
            break;
          case 4:
            createCustomerChart();
            break;
          case 5:
            createRibbonChart();
            break;
          case 6:
            createSankeyChart();
            break;
          case 7:
            createTemporalRibbonChart();
            break;
        }
      } catch (error) {
        console.error("Error creating chart:", error);
      }
    }, 300); // Delay para animación de entrada

    return () => clearTimeout(timer);
  }, [
    currentSection,
    filteredData,
    mounted,
    selectedRegion,
    selectedProduct,
    selectedDealSize,
  ]);

  const createTooltip = () => {
    // Eliminar tooltip anterior si existe
    d3.select("body").selectAll(".tooltip").remove();

    // Crear nuevo tooltip
    const tooltip = d3
      .select("body")
      .append("div")
      .attr("class", "tooltip")
      .style("opacity", 0)
      .style("position", "absolute")
      .style("background", "rgba(0, 0, 0, 0.9)")
      .style("color", "white")
      .style("padding", "12px")
      .style("border-radius", "8px")
      .style("pointer-events", "none")
      .style("font-size", "14px")
      .style("box-shadow", "0 4px 6px rgba(0, 0, 0, 0.1)")
      .style("z-index", "1000");

    // Guardar referencia al tooltip
    tooltipRef.current = tooltip;

    return tooltip;
  };

  const createTimelineChart = () => {
    const container = chartRefs.timeline.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const margin = { top: 20, right: 30, bottom: 60, left: 80 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Rest of the function remains the same...
    // Procesar datos para línea de tiempo
    const monthlyData = d3.rollup(
      filteredData,
      (v) => d3.sum(v, (d) => d.SALES),
      (d) => `${d.YEAR_ID}-${d.MONTH_ID.toString().padStart(2, "0")}`
    );

    const timelineData = Array.from(monthlyData, ([key, value]) => ({
      date: new Date(key + "-01"),
      sales: value,
      month: key,
    })).sort((a, b) => a.date.getTime() - b.date.getTime());

    const xScale = d3
      .scaleTime()
      .domain(d3.extent(timelineData, (d) => d.date) as [Date, Date])
      .range([0, width]);

    const yScale = d3
      .scaleLinear()
      .domain([0, d3.max(timelineData, (d) => d.sales) as number])
      .range([height, 0]);

    const line = d3
      .line<{ date: Date; sales: number }>()
      .x((d) => xScale(d.date))
      .y((d) => yScale(d.sales))
      .curve(d3.curveMonotoneX);

    // Agregar ejes
    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(
        d3
          .axisBottom(xScale)
          .tickFormat((domainValue: Date | d3.NumberValue, _index: number) => {
            const date =
              domainValue instanceof Date
                ? domainValue
                : new Date(Number(domainValue));
            return d3.timeFormat("%Y-%m")(date);
          })
      )
      .selectAll("text")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em")
      .attr("transform", "rotate(-45)");

    g.append("g").call(
      d3.axisLeft(yScale).tickFormat((d) => `$${d3.format(".2s")(d)}`)
    );

    // Agregar la línea con animación más lenta
    const path = g
      .append("path")
      .datum(timelineData)
      .attr("fill", "none")
      .attr("stroke", "#3b82f6")
      .attr("stroke-width", 3)
      .attr("d", line);

    const totalLength = path.node()?.getTotalLength() || 0;
    path
      .attr("stroke-dasharray", totalLength + " " + totalLength)
      .attr("stroke-dashoffset", totalLength)
      .transition()
      .duration(2000)
      .ease(d3.easeLinear)
      .attr("stroke-dashoffset", 0);

    // Crear tooltip
    const tooltip = createTooltip();

    // Agregar puntos interactivos con animación más lenta
    g.selectAll(".dot")
      .data(timelineData)
      .enter()
      .append("circle")
      .attr("class", "dot")
      .attr("cx", (d) => xScale(d.date))
      .attr("cy", (d) => yScale(d.sales))
      .attr("r", 0)
      .attr("fill", "#3b82f6")
      .style("cursor", "pointer")
      .transition()
      .delay((d, i) => i * 100)
      .duration(500)
      .attr("r", 6);

    g.selectAll(".dot")
      .on("mouseover", (event, d) => {
        const datum = d as { month: string; sales: number };
        d3.select(event.target)
          .transition()
          .duration(200)
          .attr("r", 8)
          .attr("fill", "#1d4ed8");
        tooltip.transition().duration(300).style("opacity", 0.9);
        tooltip
          .html(
            `
            <strong>Período:</strong> ${datum.month}<br/>
            <strong>Ventas:</strong> $${d3.format(",.0f")(datum.sales)}<br/>
            <strong>Promedio diario:</strong> $${d3.format(",.0f")(
              datum.sales / 30
            )}
          `
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 28 + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.target)
          .transition()
          .duration(200)
          .attr("r", 6)
          .attr("fill", "#3b82f6");
        tooltip.transition().duration(500).style("opacity", 0);
      });

    // Etiquetas
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - height / 2)
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Ventas ($)");

    g.append("text")
      .attr(
        "transform",
        `translate(${width / 2}, ${height + margin.bottom - 10})`
      )
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Período de Tiempo");
  };

  const createProductChart = () => {
    const container = chartRefs.products.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const margin = { top: 20, right: 30, bottom: 120, left: 80 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Rest of the function remains the same...
    // Procesar datos para líneas de productos
    const productData = Array.from(
      d3.rollup(
        filteredData,
        (v) => ({
          sales: d3.sum(v, (d) => d.SALES),
          orders: v.length,
          avgPrice: d3.mean(v, (d) => d.PRICEEACH) || 0,
        }),
        (d) => d.PRODUCTLINE
      ),
      ([key, value]) => ({ product: key, ...value })
    ).sort((a, b) => b.sales - a.sales);

    const xScale = d3
      .scaleBand()
      .domain(productData.map((d) => d.product))
      .range([0, width])
      .padding(0.1);

    const yScale = d3
      .scaleLinear()
      .domain([0, d3.max(productData, (d) => d.sales) as number])
      .range([height, 0]);

    const colorScale = d3.scaleOrdinal(d3.schemeSet3);

    // Agregar ejes
    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale))
      .selectAll("text")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em")
      .attr("transform", "rotate(-45)");

    g.append("g").call(
      d3.axisLeft(yScale).tickFormat((d) => `$${d3.format(".2s")(d)}`)
    );

    const tooltip = createTooltip();

    // Agregar barras con animación más lenta
    g.selectAll(".bar")
      .data(productData)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", (d) => xScale(d.product) as number)
      .attr("width", xScale.bandwidth())
      .attr("y", height)
      .attr("height", 0)
      .attr("fill", (d, i) => colorScale(i.toString()))
      .style("cursor", "pointer")
      .on("mouseover", (event, d) => {
        d3.select(event.target).transition().duration(200).attr("opacity", 0.8);
        tooltip.transition().duration(300).style("opacity", 0.9);
        tooltip
          .html(
            `
          <strong>Línea de Producto:</strong> ${d.product}<br/>
          <strong>Ventas Totales:</strong> $${d3.format(",.0f")(d.sales)}<br/>
          <strong>Número de Órdenes:</strong> ${d.orders.toLocaleString()}<br/>
          <strong>Precio Promedio:</strong> $${d3.format(",.2f")(d.avgPrice)}
        `
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 28 + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.target).transition().duration(200).attr("opacity", 1);
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .attr("y", (d) => yScale(d.sales))
      .attr("height", (d) => height - yScale(d.sales));

    // Etiquetas
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - height / 2)
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Ventas ($)");

    g.append("text")
      .attr(
        "transform",
        `translate(${width / 2}, ${height + margin.bottom - 10})`
      )
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Líneas de Productos");
  };

  const createGeographyMap = () => {
    const container = chartRefs.geography.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const width = container.clientWidth;
    const height = 400;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width)
      .attr("height", height);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    // Crear proyección del mapa
    const projection = d3
      .geoNaturalEarth1()
      .scale(150)
      .translate([width / 2, height / 2]);

    const path = d3.geoPath().projection(projection);

    // Procesar datos por país
    const countryData = Array.from(
      d3.rollup(
        filteredData,
        (v) => ({
          sales: d3.sum(v, (d) => d.SALES),
          orders: v.length,
          customers: new Set(v.map((d) => d.CUSTOMERNAME)).size,
        }),
        (d) => d.COUNTRY
      ),
      ([key, value]) => ({ country: key, ...value })
    );

    const maxSales = d3.max(countryData, (d) => d.sales) as number;
    const baseRadiusScale = d3.scaleSqrt().domain([0, maxSales]).range([8, 30]);
    const colorScale = d3
      .scaleSequential(d3.interpolateBlues)
      .domain([0, maxSales]);

    const tooltip = createTooltip();

    // Crear grupo principal para zoom
    const g = svg.append("g");

    // Variable para almacenar el nivel de zoom actual
    let currentZoomLevel = 1;

    // Configurar zoom
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 8])
      .on("zoom", (event) => {
        currentZoomLevel = event.transform.k;
        g.attr("transform", event.transform);

        // Ajustar el tamaño de los círculos inversamente al zoom
        g.selectAll(".country-circle")
          .attr("r", (d: any) => {
            const baseRadius = baseRadiusScale(d.sales);
            return baseRadius / Math.sqrt(currentZoomLevel);
          })
          .attr("stroke-width", 2 / Math.sqrt(currentZoomLevel));

        // Ajustar el tamaño de las etiquetas
        g.selectAll(".country-label")
          .style("font-size", 10 / Math.sqrt(currentZoomLevel) + "px")
          .attr("y", (d: any) => {
            const baseRadius = baseRadiusScale(d.sales);
            const adjustedRadius = baseRadius / Math.sqrt(currentZoomLevel);
            return d.y + adjustedRadius + 15 / Math.sqrt(currentZoomLevel);
          });
      });

    svg.call(zoom);

    // Coordenadas precisas de países
    const countryCoordinates: { [key: string]: [number, number] } = {
      USA: [-95, 37],
      Canada: [-106, 56],
      France: [2, 46],
      Germany: [10, 51],
      Denmark: [9, 56],
      Belgium: [4, 50],
      Switzerland: [8, 47],
      Sweden: [18, 60],
      Austria: [14, 47],
      Finland: [25, 64],
      UK: [-3, 55],
      Ireland: [-8, 53],
      Spain: [-4, 40],
      Italy: [12, 41],
      Norway: [10, 62],
      Australia: [133, -27],
      Japan: [138, 36],
      Philippines: [121, 13],
      Singapore: [103, 1],
      "New Zealand": [174, -41],
    };

    // Cargar y dibujar el mapa mundial
    const worldMapUrl =
      "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

    d3.json(worldMapUrl)
      .then((world: any) => {
        if (typeof topojson === "undefined") {
          console.error(
            "topojson no está disponible, usando mapa simplificado"
          );
          createSimpleMap();
          return;
        }

        const countries = topojson.feature(
          world,
          world.objects.countries
        ) as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry>;

        // Dibujar países de fondo
        g.selectAll(".country")
          .data(countries.features)
          .enter()
          .append("path")
          .attr("class", "country")
          .attr("d", path as any)
          .attr("fill", "#f8f9fa")
          .attr("stroke", "#dee2e6")
          .attr("stroke-width", 0.5)
          .attr("opacity", 0)
          .transition()
          .duration(1000)
          .attr("opacity", 1);

        // Agregar círculos para países con datos
        addCountryCircles();
      })
      .catch((error) => {
        console.error("Error loading world map:", error);
        createSimpleMap();
      });

    function createSimpleMap() {
      // Mapa simplificado como fallback
      const continents = [
        {
          path: `M ${width * 0.05} ${height * 0.2} Q ${width * 0.15} ${
            height * 0.15
          } ${width * 0.35} ${height * 0.25} L ${width * 0.35} ${
            height * 0.55
          } Q ${width * 0.25} ${height * 0.6} ${width * 0.05} ${
            height * 0.5
          } Z`,
          color: "#f0f0f0",
        },
        {
          path: `M ${width * 0.45} ${height * 0.2} Q ${width * 0.55} ${
            height * 0.18
          } ${width * 0.6} ${height * 0.25} L ${width * 0.6} ${
            height * 0.45
          } Q ${width * 0.5} ${height * 0.48} ${width * 0.45} ${
            height * 0.4
          } Z`,
          color: "#f0f0f0",
        },
        {
          path: `M ${width * 0.65} ${height * 0.25} Q ${width * 0.85} ${
            height * 0.2
          } ${width * 0.9} ${height * 0.35} L ${width * 0.9} ${
            height * 0.8
          } Q ${width * 0.8} ${height * 0.85} ${width * 0.65} ${
            height * 0.75
          } Z`,
          color: "#f0f0f0",
        },
      ];

      continents.forEach((continent) => {
        g.append("path")
          .attr("d", continent.path)
          .attr("fill", continent.color)
          .attr("stroke", "#ddd")
          .attr("stroke-width", 1)
          .attr("opacity", 0.3);
      });

      addCountryCircles();
    }

    function addCountryCircles() {
      // Agregar círculos para países con datos usando coordenadas fijas
      countryData.forEach((d, index) => {
        const coords = countryCoordinates[d.country];
        if (coords) {
          const projected = projection(coords);
          if (projected && !isNaN(projected[0]) && !isNaN(projected[1])) {
            const circle = g
              .append("circle")
              .attr("class", "country-circle")
              .attr("cx", projected[0])
              .attr("cy", projected[1])
              .attr("r", 0)
              .attr("fill", colorScale(d.sales))
              .attr("stroke", "#333")
              .attr("stroke-width", 2)
              .attr("opacity", 0.8)
              .style("cursor", "pointer")
              .datum(d)
              .on("mouseover", (event) => {
                const currentRadius = +d3.select(event.target).attr("r");
                d3.select(event.target)
                  .transition()
                  .duration(200)
                  .attr("stroke-width", 3 / Math.sqrt(currentZoomLevel))
                  .attr("opacity", 1);

                tooltip.transition().duration(200).style("opacity", 0.9);
                tooltip
                  .html(
                    `
                <strong>País:</strong> ${d.country}<br/>
                <strong>Ventas Totales:</strong> $${d3.format(",.0f")(
                  d.sales
                )}<br/>
                <strong>Número de Órdenes:</strong> ${d.orders.toLocaleString()}<br/>
                <strong>Clientes Únicos:</strong> ${d.customers}<br/>
                <strong>Venta Promedio:</strong> $${d3.format(",.0f")(
                  d.sales / d.orders
                )}
              `
                  )
                  .style("left", event.pageX + 10 + "px")
                  .style("top", event.pageY - 28 + "px");
              })
              .on("mouseout", (event) => {
                d3.select(event.target)
                  .transition()
                  .duration(200)
                  .attr("stroke-width", 2 / Math.sqrt(currentZoomLevel))
                  .attr("opacity", 0.8);
                tooltip.transition().duration(500).style("opacity", 0);
              });

            // Animación de aparición
            circle
              .transition()
              .duration(1000)
              .delay(index * 100)
              .attr("r", baseRadiusScale(d.sales));

            // Agregar etiquetas para países con ventas altas
            if (d.sales > maxSales * 0.15) {
              g.append("text")
                .attr("class", "country-label")
                .attr("x", projected[0])
                .attr("y", projected[1] + baseRadiusScale(d.sales) + 15)
                .attr("text-anchor", "middle")
                .style("font-size", "10px")
                .style("font-weight", "bold")
                .style("fill", "#333")
                .style("opacity", 0)
                .datum({ ...d, x: projected[0], y: projected[1] })
                .text(d.country)
                .transition()
                .delay(1500 + index * 50)
                .duration(500)
                .style("opacity", 1);
            }
          }
        }
      });
    }

    // Controles de zoom
    const controls = svg.append("g").attr("class", "zoom-controls");

    // Botón de zoom in
    const zoomInButton = controls
      .append("g")
      .attr("transform", `translate(${width - 60}, 20)`)
      .style("cursor", "pointer")
      .on("click", () => {
        svg.transition().duration(300).call(zoom.scaleBy, 1.5);
      });

    zoomInButton
      .append("rect")
      .attr("width", 30)
      .attr("height", 30)
      .attr("fill", "rgba(255, 255, 255, 0.9)")
      .attr("stroke", "#333")
      .attr("rx", 5);

    zoomInButton
      .append("text")
      .attr("x", 15)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "18px")
      .style("font-weight", "bold")
      .text("+");

    // Botón de zoom out
    const zoomOutButton = controls
      .append("g")
      .attr("transform", `translate(${width - 60}, 60)`)
      .style("cursor", "pointer")
      .on("click", () => {
        svg.transition().duration(300).call(zoom.scaleBy, 0.67);
      });

    zoomOutButton
      .append("rect")
      .attr("width", 30)
      .attr("height", 30)
      .attr("fill", "rgba(255, 255, 255, 0.9)")
      .attr("stroke", "#333")
      .attr("rx", 5);

    zoomOutButton
      .append("text")
      .attr("x", 15)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "18px")
      .style("font-weight", "bold")
      .text("−");

    // Botón de reset
    const resetButton = controls
      .append("g")
      .attr("transform", `translate(${width - 60}, 100)`)
      .style("cursor", "pointer")
      .on("click", () => {
        svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
      });

    resetButton
      .append("rect")
      .attr("width", 30)
      .attr("height", 30)
      .attr("fill", "rgba(255, 255, 255, 0.9)")
      .attr("stroke", "#333")
      .attr("rx", 5);

    resetButton
      .append("text")
      .attr("x", 15)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .text("⌂");

    // Agregar leyenda
    const legend = svg.append("g").attr("transform", `translate(20, 50)`);

    legend
      .append("text")
      .attr("x", 0)
      .attr("y", 0)
      .style("font-size", "14px")
      .style("font-weight", "bold")
      .style("fill", "#333")
      .text("Ventas por País");

    // Crear gradiente para la leyenda
    const defs = svg.append("defs");
    const linearGradient = defs
      .append("linearGradient")
      .attr("id", "legend-gradient-geo");

    linearGradient
      .selectAll("stop")
      .data(d3.range(0, 1.1, 0.1))
      .enter()
      .append("stop")
      .attr("offset", (d) => `${d * 100}%`)
      .attr("stop-color", (d) => colorScale(d * maxSales));

    legend
      .append("rect")
      .attr("x", 0)
      .attr("y", 10)
      .attr("width", 15)
      .attr("height", 80)
      .style("fill", "url(#legend-gradient-geo)")
      .style("stroke", "#333")
      .style("stroke-width", 1);

    const legendScale = d3.scaleLinear().domain([0, maxSales]).range([90, 10]);
    const legendAxis = d3
      .axisRight(legendScale)
      .tickFormat((d) => `$${d3.format(".1s")(d)}`)
      .ticks(4);

    legend.append("g").attr("transform", "translate(15, 0)").call(legendAxis);

    // Instrucciones de zoom
    legend
      .append("text")
      .attr("x", 0)
      .attr("y", 110)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("Usa la rueda del mouse");

    legend
      .append("text")
      .attr("x", 0)
      .attr("y", 125)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("o los botones para zoom");

    legend
      .append("text")
      .attr("x", 0)
      .attr("y", 140)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("Los círculos se ajustan");

    legend
      .append("text")
      .attr("x", 0)
      .attr("y", 155)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("automáticamente");
  };

  const createCustomerChart = () => {
    const container = chartRefs.customers.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const width = container.clientWidth;
    const height = 400;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width)
      .attr("height", height);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    // Procesar datos para top clientes
    const customerData = Array.from(
      d3.rollup(
        filteredData,
        (v) => ({
          sales: d3.sum(v, (d) => d.SALES),
          orders: v.length,
          avgOrderValue: d3.mean(v, (d) => d.SALES) || 0,
        }),
        (d) => d.CUSTOMERNAME
      ),
      ([key, value]) => ({ customer: key, ...value })
    )
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 15);

    const pack = d3
      .pack<{
        sales: number;
        orders: number;
        avgOrderValue: number;
        customer: string;
      }>()
      .size([width, height])
      .padding(5);

    const root = d3
      .hierarchy<
        | {
            children: {
              sales: number;
              orders: number;
              avgOrderValue: number;
              customer: string;
            }[];
          }
        | {
            sales: number;
            orders: number;
            avgOrderValue: number;
            customer: string;
          }
      >({ children: customerData })
      .sum((d: any) => d.sales);

    const nodes = pack(
      root as d3.HierarchyNode<{
        sales: number;
        orders: number;
        avgOrderValue: number;
        customer: string;
      }>
    ).leaves();

    const colorScale = d3
      .scaleSequential(d3.interpolateViridis)
      .domain(d3.extent(customerData, (d) => d.sales) as [number, number]);

    const tooltip = createTooltip();

    // Agregar círculos con animación más lenta
    svg
      .selectAll(".customer-circle")
      .data(nodes)
      .enter()
      .append("circle")
      .attr("class", "customer-circle")
      .attr("cx", (d) => d.x)
      .attr("cy", (d) => d.y)
      .attr("r", 0)
      .attr("fill", (d) => colorScale((d.data as any).sales))
      .attr("opacity", 0.8)
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .on("mouseover", (event, d) => {
        const data = d.data as any;
        d3.select(event.target)
          .transition()
          .duration(200)
          .attr("opacity", 1)
          .attr("stroke-width", 3);

        tooltip.transition().duration(300).style("opacity", 0.9);
        tooltip
          .html(
            `
            <strong>Cliente:</strong> ${data.customer}<br/>
            <strong>Ventas Totales:</strong> $${d3.format(",.0f")(
              data.sales
            )}<br/>
            <strong>Número de Órdenes:</strong> ${data.orders}<br/>
            <strong>Valor Promedio por Orden:</strong> $${d3.format(",.0f")(
              data.avgOrderValue
            )}
          `
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 28 + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.target)
          .transition()
          .duration(200)
          .attr("opacity", 0.8)
          .attr("stroke-width", 2);
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .attr("r", (d) => d.r);

    // Agregar etiquetas para círculos grandes con animación más lenta
    svg
      .selectAll(".customer-label")
      .data(nodes.filter((d) => d.r > 25))
      .enter()
      .append("text")
      .attr("class", "customer-label")
      .attr("x", (d) => d.x)
      .attr("y", (d) => d.y)
      .attr("text-anchor", "middle")
      .attr("dy", "0.3em")
      .style("font-size", (d) => Math.min(d.r / 4, 12) + "px")
      .style("fill", "white")
      .style("font-weight", "bold")
      .style("opacity", 0)
      .text((d) => {
        const name = (d.data as any).customer;
        return name.length > 15 ? name.substring(0, 12) + "..." : name;
      })
      .transition()
      .delay(1500)
      .duration(500)
      .style("opacity", 1);
  };

  const createRibbonChart = () => {
    const container = chartRefs.ribbon.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const width = container.clientWidth;
    const height = 400;
    const outerRadius = Math.min(width, height) * 0.35;
    const innerRadius = outerRadius - 60;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width)
      .attr("height", height);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    const g = svg
      .append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);

    // Procesar datos para flujos Región -> Línea de Producto
    const flowData = d3.rollup(
      filteredData,
      (v) => d3.sum(v, (d) => d.SALES),
      (d) => countryToRegion[d.COUNTRY] || "Other",
      (d) => d.PRODUCTLINE
    );

    // Convertir a matriz para chord diagram
    const regions = ["EMEA", "APAC", "NA"];
    const products = Array.from(
      new Set(filteredData.map((d) => d.PRODUCTLINE))
    );

    const matrix: number[][] = [];
    const labels: string[] = [...regions, ...products];

    // Inicializar matriz
    for (let i = 0; i < labels.length; i++) {
      matrix[i] = new Array(labels.length).fill(0);
    }

    // Llenar matriz con flujos
    regions.forEach((region, i) => {
      const regionData = flowData.get(region);
      if (regionData) {
        products.forEach((product, j) => {
          const value = regionData.get(product) || 0;
          matrix[i][regions.length + j] = value / 10000;
          matrix[regions.length + j][i] = value / 10000;
        });
      }
    });

    const chord = d3.chord().padAngle(0.05).sortSubgroups(d3.descending);
    const arc = d3.arc().innerRadius(innerRadius).outerRadius(outerRadius);
    const ribbon = d3.ribbon().radius(innerRadius);

    const chords = chord(matrix);
    const colorScale = d3.scaleOrdinal([
      ...Object.values(regionColors),
      ...d3.schemeSet2,
    ]);

    const tooltip = createTooltip();

    // Función para determinar si un elemento debe estar resaltado
    const shouldHighlight = (index: number) => {
      const label = labels[index];
      if (!selectedRegion && !selectedProduct) return true;
      if (selectedRegion && regions.includes(label) && label === selectedRegion)
        return true;
      if (
        selectedProduct &&
        products.includes(label) &&
        label === selectedProduct
      )
        return true;
      return false;
    };

    // Función para determinar si un ribbon debe estar resaltado
    const shouldHighlightRibbon = (d: any) => {
      const sourceLabel = labels[d.source.index];
      const targetLabel = labels[d.target.index];

      if (!selectedRegion && !selectedProduct) return true;

      if (selectedRegion) {
        return sourceLabel === selectedRegion || targetLabel === selectedRegion;
      }

      if (selectedProduct) {
        return (
          sourceLabel === selectedProduct || targetLabel === selectedProduct
        );
      }

      return false;
    };

    // Agregar grupos (arcos) con animación y filtros interactivos
    const group = g
      .selectAll(".group")
      .data(chords.groups)
      .enter()
      .append("g")
      .attr("class", "group");

    group
      .append("path")
      .style("fill", (d) => colorScale(d.index.toString()))
      .style("stroke", (d) =>
        d3.rgb(colorScale(d.index.toString())).darker().toString()
      )
      .attr("d", arc as any)
      .style("cursor", "pointer")
      .style("opacity", 0)
      .on("click", (event, d) => {
        const label = labels[d.index];
        if (regions.includes(label)) {
          setSelectedRegion(selectedRegion === label ? null : label);
          setSelectedProduct(null);
        } else if (products.includes(label)) {
          setSelectedProduct(selectedProduct === label ? null : label);
          setSelectedRegion(null);
        }
      })
      .on("mouseover", (event, d) => {
        tooltip.transition().duration(300).style("opacity", 0.9);
        tooltip
          .html(
            `
            <strong>${labels[d.index]}</strong><br/>
            <strong>Valor Total:</strong> $${d3.format(",.0f")(
              d.value * 10000
            )}<br/>
            <em>Click para filtrar</em>
          `
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 28 + "px");
      })
      .on("mouseout", () => {
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .style("opacity", (d) => (shouldHighlight(d.index) ? 1 : 0.2));

    // Agregar etiquetas con animación
    group
      .append("text")
      .each((d) => {
        (d as any).angle = (d.startAngle + d.endAngle) / 2;
      })
      .attr("dy", ".35em")
      .attr("transform", (d: any) => {
        return `
          rotate(${(d.angle * 180) / Math.PI - 90})
          translate(${outerRadius + 10})
          ${d.angle > Math.PI ? "rotate(180)" : ""}
        `;
      })
      .style("text-anchor", (d: any) => (d.angle > Math.PI ? "end" : null))
      .style("font-size", "10px")
      .style("font-weight", "bold")
      .style("opacity", 0)
      .style("cursor", "pointer")
      .text((d) => labels[d.index])
      .on("click", (event, d) => {
        const label = labels[d.index];
        if (regions.includes(label)) {
          setSelectedRegion(selectedRegion === label ? null : label);
          setSelectedProduct(null);
        } else if (products.includes(label)) {
          setSelectedProduct(selectedProduct === label ? null : label);
          setSelectedRegion(null);
        }
      })
      .transition()
      .delay(1500)
      .duration(500)
      .style("opacity", (d) => (shouldHighlight(d.index) ? 1 : 0.3));

    // Agregar ribbons (flujos) con animación y filtros
    g.selectAll(".ribbon")
      .data(chords)
      .enter()
      .append("path")
      .attr("class", "ribbon")
      .attr("d", ribbon as any)
      .style("fill", (d) => colorScale(d.source.index.toString()))
      .style("opacity", 0)
      .style("cursor", "pointer")
      .on("mouseover", (event, d) => {
        if (shouldHighlightRibbon(d)) {
          d3.select(event.target).style("opacity", 0.9);
          tooltip.transition().duration(300).style("opacity", 0.9);
          tooltip
            .html(
              `
              <strong>Flujo:</strong> ${labels[d.source.index]} → ${
                labels[d.target.index]
              }<br/>
              <strong>Valor:</strong> $${d3.format(",.0f")(
                d.source.value * 10000
              )}
            `
            )
            .style("left", event.pageX + 10 + "px")
            .style("top", event.pageY - 28 + "px");
        }
      })
      .on("mouseout", (event, d) => {
        d3.select(event.target).style(
          "opacity",
          shouldHighlightRibbon(d) ? 0.7 : 0.1
        );
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 50)
      .style("opacity", (d) => (shouldHighlightRibbon(d) ? 0.7 : 0.1));

    // Controles de filtro
    const controls = svg.append("g").attr("transform", `translate(20, 20)`);

    // Botón de reset
    const resetButton = controls
      .append("g")
      .style("cursor", "pointer")
      .on("click", () => {
        setSelectedRegion(null);
        setSelectedProduct(null);
      });

    resetButton
      .append("rect")
      .attr("width", 80)
      .attr("height", 30)
      .attr("fill", "rgba(255, 255, 255, 0.9)")
      .attr("stroke", "#333")
      .attr("rx", 5);

    resetButton
      .append("text")
      .attr("x", 40)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .text("Resetear");

    // Indicador de filtro activo
    if (selectedRegion || selectedProduct) {
      controls
        .append("text")
        .attr("x", 0)
        .attr("y", 50)
        .style("font-size", "12px")
        .style("fill", "#333")
        .style("font-weight", "bold")
        .text(`Filtro: ${selectedRegion || selectedProduct}`);
    }

    // Instrucciones
    controls
      .append("text")
      .attr("x", 0)
      .attr("y", height - 40)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("Click en regiones o productos para filtrar");
  };

  const createSankeyChart = () => {
    const container = chartRefs.sankey.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const margin = { top: 20, right: 20, bottom: 20, left: 20 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Procesar datos para Sankey: Región -> Línea de Producto -> Tamaño de Deal
    const sankeyData = d3.rollup(
      filteredData,
      (v) => d3.sum(v, (d) => d.SALES),
      (d) => countryToRegion[d.COUNTRY] || "Other",
      (d) => d.PRODUCTLINE,
      (d) => d.DEALSIZE
    );

    const nodes: { id: string; category: string }[] = [];
    const links: { source: string; target: string; value: number }[] = [];

    // Crear nodos y enlaces
    const regions = ["EMEA", "APAC", "NA"];
    const products = Array.from(
      new Set(filteredData.map((d) => d.PRODUCTLINE))
    );
    const dealSizes = ["Small", "Medium", "Large"];

    // Agregar nodos
    regions.forEach((region) => nodes.push({ id: region, category: "region" }));
    products.forEach((product) =>
      nodes.push({ id: product, category: "product" })
    );
    dealSizes.forEach((size) => nodes.push({ id: size, category: "dealsize" }));

    // Crear enlaces Región -> Producto
    regions.forEach((region) => {
      const regionData = sankeyData.get(region);
      if (regionData) {
        products.forEach((product) => {
          const productData = regionData.get(product);
          if (productData) {
            const totalValue = Array.from(productData.values()).reduce(
              (a, b) => a + b,
              0
            );
            if (totalValue > 0) {
              links.push({
                source: region,
                target: product,
                value: totalValue / 1000,
              });
            }
          }
        });
      }
    });

    // Crear enlaces Producto -> Deal Size
    products.forEach((product) => {
      const productDeals = d3.rollup(
        filteredData.filter((d) => d.PRODUCTLINE === product),
        (v) => d3.sum(v, (d) => d.SALES),
        (d) => d.DEALSIZE
      );

      dealSizes.forEach((size) => {
        const value = productDeals.get(size) || 0;
        if (value > 0) {
          links.push({
            source: product,
            target: size,
            value: value / 1000,
          });
        }
      });
    });

    // Crear layout manual simplificado para Sankey
    const nodeWidth = 20;
    const nodePadding = 10;

    // Posicionar nodos en columnas
    const columns = [
      regions.map((r) => ({ id: r, category: "region" })),
      products.map((p) => ({ id: p, category: "product" })),
      dealSizes.map((d) => ({ id: d, category: "dealsize" })),
    ];

    const nodePositions: {
      [key: string]: { x: number; y: number; height: number };
    } = {};

    columns.forEach((column, colIndex) => {
      const x = (colIndex * width) / (columns.length - 1);
      const columnHeight = height - nodePadding * (column.length - 1);
      const nodeHeight = columnHeight / column.length;

      column.forEach((node, nodeIndex) => {
        nodePositions[node.id] = {
          x: x,
          y: nodeIndex * (nodeHeight + nodePadding),
          height: nodeHeight,
        };
      });
    });

    const colorScale = d3.scaleOrdinal([
      ...Object.values(regionColors),
      ...d3.schemeSet2,
    ]);
    const tooltip = createTooltip();

    // Función para determinar si un nodo debe estar resaltado
    const shouldHighlightNode = (nodeId: string) => {
      if (!selectedRegion && !selectedProduct && !selectedDealSize) return true;

      if (
        selectedRegion &&
        regions.includes(nodeId) &&
        nodeId === selectedRegion
      )
        return true;
      if (
        selectedProduct &&
        products.includes(nodeId) &&
        nodeId === selectedProduct
      )
        return true;
      if (
        selectedDealSize &&
        dealSizes.includes(nodeId) &&
        nodeId === selectedDealSize
      )
        return true;

      // Resaltar nodos conectados
      if (selectedRegion) {
        return links.some(
          (link) =>
            (link.source === selectedRegion && link.target === nodeId) ||
            (link.target === selectedRegion && link.source === nodeId)
        );
      }

      if (selectedProduct) {
        return links.some(
          (link) =>
            (link.source === selectedProduct && link.target === nodeId) ||
            (link.target === selectedProduct && link.source === nodeId)
        );
      }

      if (selectedDealSize) {
        return links.some(
          (link) =>
            (link.source === selectedDealSize && link.target === nodeId) ||
            (link.target === selectedDealSize && link.source === nodeId)
        );
      }

      return false;
    };

    // Función para determinar si un enlace debe estar resaltado
    const shouldHighlightLink = (link: {
      source: string;
      target: string;
      value: number;
    }) => {
      if (!selectedRegion && !selectedProduct && !selectedDealSize) return true;

      if (selectedRegion) {
        return link.source === selectedRegion || link.target === selectedRegion;
      }

      if (selectedProduct) {
        return (
          link.source === selectedProduct || link.target === selectedProduct
        );
      }

      if (selectedDealSize) {
        return (
          link.source === selectedDealSize || link.target === selectedDealSize
        );
      }

      return false;
    };

    // Dibujar enlaces con animación más lenta
    const linkGenerator = d3
      .linkHorizontal()
      .source((d: any) => [
        nodePositions[d.source].x + nodeWidth,
        nodePositions[d.source].y + nodePositions[d.source].height / 2,
      ])
      .target((d: any) => [
        nodePositions[d.target].x,
        nodePositions[d.target].y + nodePositions[d.target].height / 2,
      ]);

    g.selectAll(".link")
      .data(links.filter((d) => d.value > 50))
      .enter()
      .append("path")
      .attr("class", "link")
      .attr("d", linkGenerator as any)
      .style("fill", "none")
      .style("stroke", (d) => {
        const sourceNode = nodes.find((n) => n.id === d.source);
        return sourceNode?.category === "region"
          ? regionColors[d.source as keyof typeof regionColors]
          : colorScale(d.source);
      })
      .style("stroke-opacity", 0)
      .style("stroke-width", (d) => Math.max(2, d.value / 50))
      .style("cursor", "pointer")
      .on("mouseover", (event, d) => {
        if (shouldHighlightLink(d)) {
          d3.select(event.target).style("stroke-opacity", 0.8);
          tooltip.transition().duration(300).style("opacity", 0.9);
          tooltip
            .html(
              `
              <strong>Flujo:</strong> ${d.source} → ${d.target}<br/>
              <strong>Valor:</strong> $${d3.format(",.0f")(d.value * 1000)}
            `
            )
            .style("left", event.pageX + 10 + "px")
            .style("top", event.pageY - 28 + "px");
        }
      })
      .on("mouseout", (event, d) => {
        d3.select(event.target).style(
          "stroke-opacity",
          shouldHighlightLink(d) ? 0.6 : 0.1
        );
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .transition()
      .duration(1000)
      .delay((d, i) => i * 100)
      .style("stroke-opacity", (d) => (shouldHighlightLink(d) ? 0.6 : 0.1));

    // Dibujar nodos con animación más lenta
    Object.entries(nodePositions).forEach(([nodeId, pos], index) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (node) {
        const nodeColor =
          node.category === "region"
            ? regionColors[nodeId as keyof typeof regionColors]
            : colorScale(node.category);

        g.append("rect")
          .attr("x", pos.x)
          .attr("y", pos.y)
          .attr("width", nodeWidth)
          .attr("height", pos.height)
          .style("fill", nodeColor)
          .style("stroke", "white")
          .style("stroke-width", 2)
          .style("cursor", "pointer")
          .style("opacity", 0)
          .on("click", () => {
            // Implementar filtrado al hacer clic en nodos
            if (node.category === "region") {
              setSelectedRegion(selectedRegion === nodeId ? null : nodeId);
              setSelectedProduct(null);
              setSelectedDealSize(null);
            } else if (node.category === "product") {
              setSelectedProduct(selectedProduct === nodeId ? null : nodeId);
              setSelectedRegion(null);
              setSelectedDealSize(null);
            } else if (node.category === "dealsize") {
              setSelectedDealSize(selectedDealSize === nodeId ? null : nodeId);
              setSelectedRegion(null);
              setSelectedProduct(null);
            }
          })
          .on("mouseover", (event) => {
            tooltip.transition().duration(300).style("opacity", 0.9);
            tooltip
              .html(
                `
            <strong>Nodo:</strong> ${nodeId}<br/>
            <strong>Categoría:</strong> ${node.category}<br/>
            <em>Click para filtrar</em>
          `
              )
              .style("left", event.pageX + 10 + "px")
              .style("top", event.pageY - 28 + "px");
          })
          .on("mouseout", () => {
            tooltip.transition().duration(500).style("opacity", 0);
          })
          .transition()
          .duration(800)
          .delay(index * 50)
          .style("opacity", (nodeId) =>
            shouldHighlightNode(nodeId as string) ? 1 : 0.3
          );

        // Agregar etiquetas con animación más lenta
        g.append("text")
          .attr("x", pos.x + nodeWidth / 2)
          .attr("y", pos.y + pos.height / 2)
          .attr("dy", "0.35em")
          .attr("text-anchor", "middle")
          .style("font-size", "10px")
          .style("fill", "white")
          .style("font-weight", "bold")
          .style("opacity", 0)
          .text(nodeId.length > 8 ? nodeId.substring(0, 6) + "..." : nodeId)
          .transition()
          .delay(1200 + index * 30)
          .duration(500)
          .style("opacity", shouldHighlightNode(nodeId) ? 1 : 0.3);
      }
    });

    // Controles de filtro
    const controls = svg.append("g").attr("transform", `translate(20, 20)`);

    // Botón de reset
    const resetButton = controls
      .append("g")
      .style("cursor", "pointer")
      .on("click", () => {
        setSelectedRegion(null);
        setSelectedProduct(null);
        setSelectedDealSize(null);
      });

    resetButton
      .append("rect")
      .attr("width", 80)
      .attr("height", 30)
      .attr("fill", "rgba(255, 255, 255, 0.9)")
      .attr("stroke", "#333")
      .attr("rx", 5);

    resetButton
      .append("text")
      .attr("x", 40)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .text("Resetear");

    // Indicador de filtro activo
    if (selectedRegion || selectedProduct || selectedDealSize) {
      controls
        .append("text")
        .attr("x", 0)
        .attr("y", 50)
        .style("font-size", "12px")
        .style("fill", "#333")
        .style("font-weight", "bold")
        .text(`Filtro: $selectedRegion || selectedProduct || selectedDealSize`);
    }

    // Instrucciones\
    controls
      .append("text")
      .attr("x", 0)
      .attr("y", height - 40)
      .style("font-size", "10px")
      .style("fill", "#666")
      .text("Click en nodos para filtrar");
  };

  const createTemporalRibbonChart = () => {
    const container = chartRefs.temporal.current;
    if (!container) return;

    d3.select(container).selectAll("*").remove();

    const margin = { top: 40, right: 40, bottom: 40, left: 40 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    // Create SVG without transition first
    const svg = d3
      .select(container)
      .append("svg")
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom);

    // Apply transition after SVG is created
    svg.style("opacity", 0).transition().duration(800).style("opacity", 1);

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Procesar datos temporales: Año -> Trimestre\
    const temporalData = d3.rollup(
      filteredData,
      (v) => d3.sum(v, (d) => d.SALES),
      (d) => d.YEAR_ID,
      (d) => `Q$d.QTR_ID`
    );

    const years = Array.from(temporalData.keys()).sort();
    const quarters = ["Q1", "Q2", "Q3", "Q4"];

    // Crear datos para stream graph
    const streamData: { year: number; quarter: string; value: number }[] = [];

    years.forEach((year) => {
      const yearData = temporalData.get(year);
      if (yearData) {
        quarters.forEach((quarter) => {
          streamData.push({
            year: year,
            quarter: quarter,
            value: yearData.get(quarter) || 0,
          });
        });
      }
    });

    // Agrupar por trimestre para stack
    const stackData = quarters.map((quarter) => ({
      key: quarter,
      values: years.map((year) => {
        const entry = streamData.find(
          (d) => d.year === year && d.quarter === quarter
        );
        return {
          year: year,
          value: entry ? entry.value : 0,
        };
      }),
    }));

    const xScale = d3
      .scaleLinear()
      .domain(d3.extent(years) as [number, number])
      .range([0, width]);

    const yScale = d3
      .scaleLinear()
      .domain([
        0,
        d3.max(stackData, (d) => d3.max(d.values, (v) => v.value)) as number,
      ])
      .range([height, 0]);

    const colorScale = d3.scaleOrdinal(d3.schemeSet1);

    const area = d3
      .area<{ year: number; value: number }>()
      .x((d) => xScale(d.year))
      .y0(height)
      .y1((d) => yScale(d.value))
      .curve(d3.curveCardinal);

    const tooltip = createTooltip();

    // Agregar áreas para cada trimestre con animación más lenta
    stackData.forEach((quarterData, index) => {
      const path = g
        .append("path")
        .datum(quarterData.values)
        .attr("fill", colorScale(quarterData.key))
        .attr("opacity", 0)
        .attr("stroke", colorScale(quarterData.key))
        .attr("stroke-width", 2)
        .attr("d", area)
        .style("cursor", "pointer")
        .on("mouseover", (event, d) => {
          d3.select(event.target).attr("opacity", 0.9);
          tooltip.transition().duration(300).style("opacity", 0.9);
          tooltip
            .html(
              `
              <strong>Trimestre:</strong> $quarterData.key<br/>\
              <strong>Ventas Promedio:</strong> $$d3.format(",.0f")(d3.mean(quarterData.values, (v) => v.value) || 0)
            `
            )
            .style("left", event.pageX + 10 + "px")
            .style("top", event.pageY - 28 + "px");
        })
        .on("mouseout", (event, d) => {
          d3.select(event.target).attr("opacity", 0.7);
          tooltip.transition().duration(500).style("opacity", 0);
        });

      // Animación más lenta para las áreas
      path
        .transition()
        .duration(1000)
        .delay(index * 200)
        .attr("opacity", 0.7);

      // Agregar puntos interactivos con animación más lenta
      g.selectAll(`.dot-${index}`)
        .data(quarterData.values)
        .enter()
        .append("circle")
        .attr("class", `dot-${index}`)
        .attr("cx", (d) => xScale(d.year))
        .attr("cy", (d) => yScale(d.value))
        .attr("r", 0)
        .attr("fill", colorScale(quarterData.key))
        .attr("stroke", "white")
        .attr("stroke-width", 2)
        .style("cursor", "pointer")
        .on("mouseover", (event, d) => {
          d3.select(event.target).transition().duration(300).attr("r", 6);
          tooltip.transition().duration(300).style("opacity", 0.9);
          tooltip
            .html(
              `
              <strong>Año:</strong> ${d.year}<br/>
              <strong>Trimestre:</strong> ${quarterData.key}<br/>
              <strong>Ventas:</strong> $${d3.format(",.0f")(d.value)}
            `
            )
            .style("left", event.pageX + 10 + "px")
            .style("top", event.pageY - 28 + "px");
        })
        .on("mouseout", (event, d) => {
          d3.select(event.target).transition().duration(300).attr("r", 4);
          tooltip.transition().duration(500).style("opacity", 0);
        })
        .transition()
        .duration(500)
        .delay((d, i) => 1000 + index * 200 + i * 100)
        .attr("r", 4);
    });

    // Agregar ejes
    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickFormat(d3.format("d")));

    g.append("g").call(
      d3.axisLeft(yScale).tickFormat((d) => `$${d3.format(".2s")(d)}`)
    );

    // Agregar leyenda con animación más lenta\
    const legend = g
      .append("g")
      .attr("transform", `translate(${width - 100}, 20)`);

    quarters.forEach((quarter, index) => {
      const legendRow = legend
        .append("g")
        .attr("transform", `translate(0, ${index * 20})`)
        .style("opacity", 0);

      legendRow
        .append("rect")
        .attr("width", 15)
        .attr("height", 15)
        .attr("fill", colorScale(quarter))
        .attr("opacity", 0.7);

      legendRow
        .append("text")
        .attr("x", 20)
        .attr("y", 12)
        .style("font-size", "12px")
        .text(quarter);

      legendRow
        .transition()
        .delay(1800 + index * 100)
        .duration(500)
        .style("opacity", 1);
    });

    // Etiquetas de ejes
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - height / 2)
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Ventas ($)");

    g.append("text")
      .attr(
        "transform",
        `translate(${width / 2}, ${height + margin.bottom - 5})`
      )
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .text("Año");
  };

  const scrollToSection = (section: number) => {
    if (scrollContainerRef.current) {
      const targetScroll = section * scrollContainerRef.current.clientHeight;
      const currentScroll = scrollContainerRef.current.scrollTop;
      const distance = Math.abs(targetScroll - currentScroll);
      const duration = Math.min(2000, Math.max(800, distance * 2));

      const startTime = performance.now();
      const startScroll = currentScroll;

      const animateScroll = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function para suavizar
        const easeInOutCubic = (t: number) =>
          t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
        const easedProgress = easeInOutCubic(progress);

        const currentPosition =
          startScroll + (targetScroll - startScroll) * easedProgress;
        scrollContainerRef.current!.scrollTop = currentPosition;

        if (progress < 1) {
          requestAnimationFrame(animateScroll);
        }
      };

      requestAnimationFrame(animateScroll);
    }
  };

  const availableYears = Array.from(
    new Set(data.map((d) => d.YEAR_ID.toString()))
  ).sort();
  const availableQuarters = ["1", "2", "3", "4"];

  // No renderizar hasta que esté montado
  if (!mounted) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-white mt-4 text-xl">Cargando datos de ventas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Controles de Filtros Desplegables */}
      <div className="fixed top-4 left-4 z-50">
        <div className="bg-white/10 backdrop-blur rounded-lg overflow-hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="w-full text-white hover:bg-white/20 flex items-center justify-between p-3"
          >
            <span className="text-sm font-semibold">Filtros</span>
            {showFilters ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>

          {showFilters && (
            <div className="p-4 space-y-3 border-t border-white/20">
              <div>
                <label className="text-white text-xs mb-1 block">Año</label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-32 text-xs">
                    <SelectValue placeholder="Año" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los años</SelectItem>
                    {availableYears.map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {currentSection === 7 && (
                <div>
                  <label className="text-white text-xs mb-1 block">
                    Trimestre
                  </label>
                  <Select
                    value={selectedQuarter}
                    onValueChange={setSelectedQuarter}
                  >
                    <SelectTrigger className="w-32 text-xs">
                      <SelectValue placeholder="Trimestre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {availableQuarters.map((quarter) => (
                        <SelectItem key={quarter} value={quarter}>
                          Q{quarter}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Filtros específicos para Ribbon Chart y Sankey */}
              {(currentSection === 5 || currentSection === 6) && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={
                        selectedRegion || selectedProduct || selectedDealSize
                          ? "default"
                          : "ghost"
                      }
                      onClick={() => {
                        setSelectedRegion(null);
                        setSelectedProduct(null);
                        setSelectedDealSize(null);
                      }}
                      className="text-xs"
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Reset
                    </Button>
                  </div>
                  {(selectedRegion || selectedProduct || selectedDealSize) && (
                    <div className="text-white text-xs">
                      <strong>Filtro activo:</strong>{" "}
                      {selectedRegion || selectedProduct || selectedDealSize}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navegación Desplegable */}
      <div className="fixed top-4 right-4 z-50">
        <div className="bg-white/10 backdrop-blur rounded-lg overflow-hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowNavigation(!showNavigation)}
            className="w-full text-white hover:bg-white/20 flex items-center justify-between p-3"
          >
            <Menu className="h-4 w-4" />
            <span className="text-sm font-semibold ml-2">Navegación</span>
            {showNavigation ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>

          {showNavigation && (
            <div className="p-2 space-y-1 border-t border-white/20">
              {[
                "Inicio",
                "Cronología",
                "Productos",
                "Geografía",
                "Clientes",
                "Flujos",
                "Sankey",
                "Temporal",
              ].map((label, index) => (
                <Button
                  key={index}
                  variant={currentSection === index ? "default" : "ghost"}
                  size="sm"
                  onClick={() => {
                    scrollToSection(index);
                    setShowNavigation(false);
                  }}
                  className="w-full text-xs justify-start"
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Contenedor de Scroll */}
      <div
        ref={scrollContainerRef}
        className="h-screen overflow-y-scroll snap-y snap-mandatory"
        style={{ scrollBehavior: "auto" }}
      >
        {/* Sección 1: Introducción */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 snap-start transition-all duration-1000 ${
            sectionVisibility[0]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="text-center text-white max-w-4xl px-8">
            <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Ventas de Wheels & More S.A
            </h1>
            <p className="text-xl mb-8 text-gray-300">
              Un viaje interactivo a través de{" "}
              {filteredData.length.toLocaleString()} registros de ventas
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-500 hover:scale-105">
                <div className="text-3xl font-bold text-blue-400">
                  ${d3.format(".2s")(d3.sum(filteredData, (d) => d.SALES))}
                </div>
                <div className="text-sm text-gray-300">Ventas Totales</div>
              </Card>
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-500 hover:scale-105">
                <div className="text-3xl font-bold text-green-400">
                  {new Set(filteredData.map((d) => d.CUSTOMERNAME)).size}
                </div>
                <div className="text-sm text-gray-300">Clientes</div>
              </Card>
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-500 hover:scale-105">
                <div className="text-3xl font-bold text-purple-400">
                  {new Set(filteredData.map((d) => d.PRODUCTLINE)).size}
                </div>
                <div className="text-sm text-gray-300">Líneas de Productos</div>
              </Card>
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-500 hover:scale-105">
                <div className="text-3xl font-bold text-orange-400">
                  {new Set(filteredData.map((d) => d.COUNTRY)).size}
                </div>
                <div className="text-sm text-gray-300">Países</div>
              </Card>
            </div>
            <div className="mt-12 animate-bounce">
              <div className="text-gray-400">Deslice para explorar</div>
              <div className="text-2xl">↓</div>
            </div>
          </div>
        </section>

        {/* Secciones con layout texto a la derecha y gráfico a la izquierda */}
        {/* Sección 2: Cronología */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-800 snap-start transition-all duration-1000 ${
            sectionVisibility[1]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.timeline} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Ventas a lo Largo del Tiempo
              </h2>
              <p className="text-xl text-blue-200 mb-4">
                Siguiendo el viaje desde 2003 hasta 2005
              </p>
              <p className="text-blue-100">
                Nuestro análisis parte desde los inicios del negocio, el cual
                como se puede observar presentó un crecimiento constante
                acompañado de ciertos picos de ventas clave como el de Noviembre
                de 2003.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 3: Líneas de Productos */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 to-purple-800 snap-start transition-all duration-1000 ${
            sectionVisibility[2]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.products} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Ingresos por Productos
              </h2>
              <p className="text-xl text-purple-200 mb-4">
                ¿Cuáles líneas de productos generaron más ingresos?
              </p>
              <p className="text-purple-100">
                Entre las líneas de productos más rentables se encuentran las
                motocicletas, autos vintage y autos clásicos, en esta última
                categoría se registró el mayor número de órdenes y ventas a
                través de los años.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 4: Geografía */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-green-900 to-green-800 snap-start transition-all duration-1000 ${
            sectionVisibility[3]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.geography} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Distribución Global
              </h2>
              <p className="text-xl text-green-200 mb-4">
                Ventas por países con fronteras definidas
              </p>
              <p className="text-green-100">
                Estados Unidos lidera las ventas regionales con $3,627,983
                mientras que Irlanda representa la menor cantidad de ingresos
                registrados con solo $57,756.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 5: Top Clientes */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-orange-900 to-red-800 snap-start transition-all duration-1000 ${
            sectionVisibility[4]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.customers} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Clientes Campeones
              </h2>
              <p className="text-xl text-orange-200 mb-4">
                Top 15 clientes por volumen total de ventas
              </p>
              <p className="text-orange-100">
                3er lugar para "Australlian Collectors,Co." con 55 órdenes, 2do
                lugar para "Mini Gifts Distributors Ldt." con 180 órdenes y el
                primer lugar es paara... ¡"Euro Shopping Channel" con la
                sorprendente suma de 259 órdenes! Agradecemos a todos por su
                lealtad y confianza en nuestros productos.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 6: Gráfico de Cinta (Ribbon) */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 to-purple-900 snap-start transition-all duration-1000 ${
            sectionVisibility[5]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.ribbon} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Flujos de Regiones a Productos
              </h2>
              <p className="text-xl text-indigo-200 mb-4">
                Conexiones entre regiones y líneas de productos
              </p>
              <p className="text-indigo-100">
                La región de Europa, Oriente Medio y África (EMEA) es la
                principal fuente de ingresos, con un total de $4,979,272 en
                ventas, seguida por América del Norte (NA) con $3,852,061 y Asia
                Pacífico (APAC) con $1,201,295.
                <br />
                <br />
                En cada región, por lejos, la línea
                de productos más popular es la de autos clásicos.

              </p>
            </div>
          </div>
        </section>

        {/* Sección 7: Diagrama Sankey */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-teal-900 to-cyan-800 snap-start transition-all duration-1000 ${
            sectionVisibility[6]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="max-w-6xl w-full px-8 flex flex-col md:flex-row items-center">
            <div className="w-full md:w-2/3 mb-8 md:mb-0">
              <Card className="p-6 bg-white/10 backdrop-blur border-white/20 transform transition-all duration-700 hover:scale-[1.02]">
                <div ref={chartRefs.sankey} className="w-full"></div>
              </Card>
            </div>
            <div className="w-full md:w-1/3 md:pl-8">
              <h2 className="text-4xl font-bold text-white mb-4">
                Flujo de Ventas por Regiones
              </h2>
              <p className="text-xl text-teal-200 mb-4">
                Región → Producto → Tamaño de Deal
              </p>
              <p className="text-teal-100">
                Norteamérica concentra gran parte de sus operaciones en deals medianos, mientras
                que APAC mantiene una distribución más equilibrada entre productos y tamaños,
                reflejando variedad en sus importaciones.
                <br />
                <br />
                EMEA, por su parte, muestra un enfoque marcado hacia autos clásicos y
                avanza con fuerza hacia deals medianos.
              </p>
            </div>
          </div>
        </section>

        {/* Sección 8: Cinta Temporal */}
        <section
          className={`h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 snap-start transition-all duration-1000 ${
            sectionVisibility[7]
              ? "opacity-100 transform translate-y-0"
              : "opacity-0 transform translate-y-10"
          }`}
        >
          <div className="w-full md:w-1/3 md:pl-8">
            <h2 className="text-3xl font-bold text-white mb-4">
              Conclusiones
            </h2>
            <p className="text-gray-100">
              Nuestro crecimiento sostenido desde 2003, con picos estratégicos,
              demuestran que hemos encontrado la fórmula perfecta: productos
              de nicho de alta calidad + diversificación geográfica inteligente
              + relaciones B2B sólidas = un imperio global de maquinaria de transporte
              que transforma la pasión por la movilidad en resultados extraordinarios.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
