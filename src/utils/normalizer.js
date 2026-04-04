/**
 * 入力座標を0-100の正規化座標に変換する
 */
export function normalizeStrokes(strokes, canvasWidth, canvasHeight) {
  return strokes.map(stroke => ({
    points: stroke.points.map(p => ({
      x: (p.x / canvasWidth) * 100,
      y: (p.y / canvasHeight) * 100,
    }))
  }));
}

/**
 * ストロークの点列をリサンプリングして均等な間隔にする
 */
export function resamplePoints(points, numPoints = 20) {
  if (points.length < 2) return points;

  const totalLength = pathLength(points);
  if (totalLength === 0) return [points[0]];

  const interval = totalLength / (numPoints - 1);
  const resampled = [{ ...points[0] }];
  let d = 0;

  for (let i = 1; i < points.length; i++) {
    const segLen = dist(points[i - 1], points[i]);
    if (segLen === 0) continue;

    let remaining = segLen;
    let prev = points[i - 1];

    while (d + remaining >= interval && resampled.length < numPoints) {
      const t = (interval - d) / remaining;
      const newPoint = {
        x: prev.x + t * (points[i].x - prev.x),
        y: prev.y + t * (points[i].y - prev.y),
      };
      resampled.push(newPoint);
      remaining -= (interval - d);
      d = 0;
      prev = newPoint;
    }
    d += remaining;
  }

  while (resampled.length < numPoints) {
    resampled.push({ ...points[points.length - 1] });
  }

  return resampled.slice(0, numPoints);
}

function pathLength(points) {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += dist(points[i - 1], points[i]);
  }
  return len;
}

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/**
 * ストロークの方向ベクトル（始点→終点）を返す
 */
export function strokeDirection(points) {
  if (points.length < 2) return { dx: 0, dy: 0 };
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return { dx: 0, dy: 0 };
  return { dx: dx / len, dy: dy / len };
}

/**
 * ストロークのバウンディングボックスを計算
 */
export function boundingBox(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}
