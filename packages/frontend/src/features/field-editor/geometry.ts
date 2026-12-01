export type Coordinates = { lat: number; lng: number };
export type ObjectKind = "plant" | "pole";
export type MapPoint = Coordinates & { id: string };
export type FieldObject = MapPoint & { kind: ObjectKind };
export type DraftField = {
  id: string;
  name: string;
  boundary: MapPoint[];
  closed: boolean;
  objects: FieldObject[];
};

type Point = { x: number; y: number };

const metersPerDegree = (6_371_008.8 * Math.PI) / 180;
const edgeTolerance = 0.001;
export const gridLimit = 500;

function localProjection(origin: Coordinates) {
  const metersPerLongitude = metersPerDegree * Math.cos((origin.lat * Math.PI) / 180);
  return {
    project({ lat, lng }: Coordinates): Point {
      const longitudeDelta = lng - origin.lng;
      return {
        x: (longitudeDelta - 360 * Math.round(longitudeDelta / 360)) * metersPerLongitude,
        y: (lat - origin.lat) * metersPerDegree,
      };
    },
    unproject({ x, y }: Point): Coordinates {
      return { lat: origin.lat + y / metersPerDegree, lng: origin.lng + x / metersPerLongitude };
    },
  };
}

function insidePolygon({ x, y }: Point, polygon: Point[]) {
  let inside = false;
  for (const [index, start] of polygon.entries()) {
    const end = polygon[(index + 1) % polygon.length]!;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    const along = (x - start.x) * dx + (y - start.y) * dy;
    const cross = (x - start.x) * dy - (y - start.y) * dx;
    if (
      length > 0 &&
      Math.abs(cross) <= edgeTolerance * length &&
      along >= -edgeTolerance * length &&
      along <= length * (length + edgeTolerance)
    ) {
      return true;
    }
    if (start.y > y !== end.y > y && x < start.x + ((y - start.y) * dx) / dy) {
      inside = !inside;
    }
  }
  return inside;
}

export function generateGrid(
  field: DraftField,
  kind: ObjectKind,
  spacing: number,
  [origin, end, outer]: [Coordinates, Coordinates, Coordinates],
) {
  if (!Number.isFinite(spacing) || spacing <= 0) {
    return { error: "Enter a spacing greater than zero." };
  }
  const projection = localProjection(origin);
  const edge = projection.project(end);
  const length = Math.hypot(edge.x, edge.y);
  if (length < edgeTolerance) return { error: "Select a different end for the first row." };

  const cos = edge.x / length;
  const sin = edge.y / length;
  const side = projection.project(outer);
  const width = side.y * cos - side.x * sin;
  if (Math.abs(width) < edgeTolerance) return { error: "Select a point off the first row." };

  // Fit whole intervals between the chosen endpoints.
  const columns = Math.max(1, Math.round(length / spacing));
  const rows = Math.max(1, Math.round(Math.abs(width) / spacing));
  if ((columns + 1) * (rows + 1) > gridLimit) {
    return { error: "Use a larger spacing. Each grid can contain up to " + gridLimit + " points." };
  }
  const polygon = field.closed ? field.boundary.map((point) => projection.project(point)) : [];
  const existing = field.objects
    .filter((object) => object.kind === kind)
    .map((point) => projection.project(point));
  const duplicateTolerance = Math.min(length / columns / 4, Math.abs(width) / rows / 4, 0.1);
  const coordinates: Coordinates[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const along = (column * length) / columns;
      const across = (row * width) / rows;
      const point = { x: along * cos - across * sin, y: along * sin + across * cos };
      if (polygon.length && !insidePolygon(point, polygon)) continue;
      if (existing.some(({ x, y }) => Math.hypot(x - point.x, y - point.y) < duplicateTolerance)) {
        continue;
      }
      coordinates.push(projection.unproject(point));
    }
  }
  return { coordinates };
}

export function snapPoint(point: Point, anchors: Iterable<Point>, tolerance = 7) {
  let x: number | undefined;
  let y: number | undefined;
  let xDistance = tolerance;
  let yDistance = tolerance;
  for (const anchor of anchors) {
    const dx = Math.abs(point.x - anchor.x);
    const dy = Math.abs(point.y - anchor.y);
    if (dx < xDistance) {
      x = anchor.x;
      xDistance = dx;
    }
    if (dy < yDistance) {
      y = anchor.y;
      yDistance = dy;
    }
  }
  return { position: { x: x ?? point.x, y: y ?? point.y }, vertical: x, horizontal: y };
}
