const SVG_NS = "http://www.w3.org/2000/svg";
const SIZE = 220;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_OUTER_RING = 102;
const R_TICK_OUTER = 97;
const R_TICK_MINOR = 91;
const R_TICK_MAJOR = 87;
const R_LABEL = 76;
const R_TRACK = 58;
const TRACK_WIDTH = 12;
const R_DISC = 52;

const CARDINAL_HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function polarToCartesian(radius, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(rad),
    y: CY + radius * Math.sin(rad),
  };
}

function describeArc(radius, startDeg, endDeg) {
  const sweep = (endDeg - startDeg + 360) % 360;
  if (sweep === 0) return "";
  const start = polarToCartesian(radius, startDeg);
  const end = polarToCartesian(radius, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function describeWedge(radius, startDeg, endDeg) {
  const sweep = (endDeg - startDeg + 360) % 360;
  if (sweep === 0) return "";
  const start = polarToCartesian(radius, startDeg);
  const end = polarToCartesian(radius, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export function createClockElement({
  startDeg,
  endDeg,
  nowDeg = 0,
  isMarket = false,
  isOpen = false,
  label = "",
}) {
  const wrapper = document.createElement("div");
  wrapper.className = `clock${isMarket ? " clock-market" : ""}${
    isOpen ? " clock-open" : ""
  }`;

  const svg = svgEl("svg", {
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    class: "clock-svg",
    role: "img",
    "aria-label": label,
  });

  // Outer bezel plate
  svg.appendChild(
    svgEl("circle", {
      cx: CX,
      cy: CY,
      r: R_OUTER_RING,
      class: "dial-plate",
    })
  );

  // Night hemisphere (18:00 left -> 00:00 top -> 06:00 right)
  svg.appendChild(
    svgEl("path", {
      d: `M ${CX - R_DISC} ${CY} A ${R_DISC} ${R_DISC} 0 0 1 ${CX + R_DISC} ${CY} Z`,
      class: "dial-night",
    })
  );

  // Daylight hemisphere (06:00 right -> 12:00 bottom -> 18:00 left)
  svg.appendChild(
    svgEl("path", {
      d: `M ${CX + R_DISC} ${CY} A ${R_DISC} ${R_DISC} 0 0 1 ${CX - R_DISC} ${CY} Z`,
      class: "dial-day",
    })
  );

  // Track background circle
  svg.appendChild(
    svgEl("circle", {
      cx: CX,
      cy: CY,
      r: R_TRACK,
      "stroke-width": TRACK_WIDTH,
      class: "dial-track",
    })
  );

  // Active sector wedge fill + bold bezel arc
  const wedgePath = describeWedge(R_DISC, startDeg, endDeg);
  if (wedgePath) {
    svg.appendChild(
      svgEl("path", {
        d: wedgePath,
        class: "dial-sector-fill",
      })
    );
  }

  const arcPath = describeArc(R_TRACK, startDeg, endDeg);
  if (arcPath) {
    svg.appendChild(
      svgEl("path", {
        d: arcPath,
        "stroke-width": TRACK_WIDTH,
        class: "dial-sector-arc",
      })
    );
  }

  // Subtle horizon line dividing night / day (06:00 - 18:00)
  svg.appendChild(
    svgEl("line", {
      x1: CX - R_DISC,
      y1: CY,
      x2: CX + R_DISC,
      y2: CY,
      class: "dial-horizon",
    })
  );

  // Subtle inner center ring
  svg.appendChild(
    svgEl("circle", {
      cx: CX,
      cy: CY,
      r: R_DISC,
      class: "dial-inner-ring",
    })
  );

  // 24 hour ticks
  for (let h = 0; h < 24; h += 1) {
    const isMajor = h % 3 === 0;
    const deg = h * 15;
    const p1 = polarToCartesian(R_TICK_OUTER, deg);
    const p2 = polarToCartesian(isMajor ? R_TICK_MAJOR : R_TICK_MINOR, deg);
    svg.appendChild(
      svgEl("line", {
        x1: p1.x.toFixed(2),
        y1: p1.y.toFixed(2),
        x2: p2.x.toFixed(2),
        y2: p2.y.toFixed(2),
        class: isMajor ? "dial-tick dial-tick-major" : "dial-tick",
      })
    );
  }

  // Upright cardinal numerals (00, 03, 06, 09, 12, 15, 18, 21)
  CARDINAL_HOURS.forEach((hour) => {
    const pos = polarToCartesian(R_LABEL, hour * 15);
    const text = svgEl("text", {
      x: pos.x.toFixed(2),
      y: pos.y.toFixed(2),
      "text-anchor": "middle",
      "dominant-baseline": "central",
      class:
        hour === 0 || hour === 12
          ? "dial-label dial-label-primary"
          : "dial-label",
    });
    text.textContent = String(hour).padStart(2, "0");
    svg.appendChild(text);
  });

  // Live "NOW" needle group (rotated every second)
  const nowGroup = svgEl("g", {
    class: "dial-now-group",
    transform: `rotate(${nowDeg.toFixed(2)} ${CX} ${CY})`,
  });

  nowGroup.appendChild(
    svgEl("line", {
      x1: CX,
      y1: CY + 10,
      x2: CX,
      y2: CY - R_TICK_MAJOR + 2,
      class: "dial-now-hand",
    })
  );

  nowGroup.appendChild(
    svgEl("circle", {
      cx: CX,
      cy: CY - R_TRACK,
      r: 3.75,
      class: "dial-now-dot",
    })
  );

  nowGroup.appendChild(
    svgEl("circle", {
      cx: CX,
      cy: CY,
      r: 4,
      class: "dial-now-pivot",
    })
  );

  svg.appendChild(nowGroup);
  wrapper.appendChild(svg);

  return {
    element: wrapper,
    nowGroup,
    updateNow(deg, openState) {
      nowGroup.setAttribute("transform", `rotate(${deg.toFixed(2)} ${CX} ${CY})`);
      wrapper.classList.toggle("clock-open", Boolean(openState));
    },
  };
}
