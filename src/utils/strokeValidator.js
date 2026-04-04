import { resamplePoints, strokeDirection, boundingBox } from './normalizer';

/**
 * 漢字の書き取りを判定する
 * @param {Array} inputStrokes - ユーザーが書いたストローク [{points: [{x,y}...]}]
 * @param {Object} kanjiData - KanjiVGの手本データ
 * @param {number} tolerance - 許容誤差（デフォルト15）
 * @returns {{ score, strokeOrder, shape, overflow, details }}
 */
export function validateKanji(inputStrokes, kanjiData, tolerance = 15) {
  const refStrokes = kanjiData.strokes;
  const details = [];

  // 画数チェック
  if (inputStrokes.length !== refStrokes.length) {
    return {
      score: 0,
      strokeOrder: 0,
      shape: 0,
      overflow: 0,
      details: [{
        message: `画数が違います。正しくは${refStrokes.length}画ですが、${inputStrokes.length}画書かれました。`
      }],
      passed: false,
    };
  }

  let orderScore = 0;
  let shapeScore = 0;
  let overflowScore = 0;

  for (let i = 0; i < refStrokes.length; i++) {
    const inputPoints = resamplePoints(inputStrokes[i].points, 20);
    const refPoints = resamplePoints(refStrokes[i].points, 20);

    // 1. 筆順（方向）チェック
    const inputDir = strokeDirection(inputStrokes[i].points);
    const refDir = strokeDirection(refStrokes[i].points);
    const dirSimilarity = inputDir.dx * refDir.dx + inputDir.dy * refDir.dy;
    const strokeOrderOk = dirSimilarity > 0.3;
    if (strokeOrderOk) {
      orderScore += 1;
    } else {
      details.push({ stroke: i + 1, message: `${i + 1}画目の方向が違います` });
    }

    // 2. 形状チェック（平均距離）
    const avgDist = averagePointDistance(inputPoints, refPoints);
    const shapeOk = avgDist <= tolerance * 1.5;
    const shapeVal = shapeOk ? Math.max(0, 1 - avgDist / (tolerance * 2)) : 0;
    shapeScore += shapeVal;

    if (!shapeOk) {
      details.push({ stroke: i + 1, message: `${i + 1}画目の形が手本と違います` });
    }

    // 3. はみ出しチェック
    const refBB = boundingBox(refStrokes[i].points);
    const inputBB = boundingBox(inputStrokes[i].points);
    const margin = tolerance;
    const overflowOk =
      inputBB.minX >= refBB.minX - margin &&
      inputBB.minY >= refBB.minY - margin &&
      inputBB.maxX <= refBB.maxX + margin &&
      inputBB.maxY <= refBB.maxY + margin;

    if (overflowOk) {
      overflowScore += 1;
    } else {
      details.push({ stroke: i + 1, message: `${i + 1}画目がはみ出しています` });
    }
  }

  const n = refStrokes.length;
  const orderPct = (orderScore / n) * 100;
  const shapePct = (shapeScore / n) * 100;
  const overflowPct = (overflowScore / n) * 100;

  // 加重平均: 筆順40% + 形状40% + はみ出し20%
  const score = Math.round(orderPct * 0.4 + shapePct * 0.4 + overflowPct * 0.2);

  return {
    score,
    strokeOrder: Math.round(orderPct),
    shape: Math.round(shapePct),
    overflow: Math.round(overflowPct),
    details,
    passed: score >= 70,
  };
}

/**
 * 2つの点列間の平均ユークリッド距離
 */
function averagePointDistance(points1, points2) {
  const len = Math.min(points1.length, points2.length);
  if (len === 0) return Infinity;

  let totalDist = 0;
  for (let i = 0; i < len; i++) {
    const dx = points1[i].x - points2[i].x;
    const dy = points1[i].y - points2[i].y;
    totalDist += Math.sqrt(dx * dx + dy * dy);
  }
  return totalDist / len;
}

/**
 * スコアに応じた評価を返す
 */
export function getGrade(score) {
  if (score >= 90) return { grade: 'hanamaru', label: '花丸', emoji: '💮' };
  if (score >= 70) return { grade: 'maru', label: '丸', emoji: '⭕' };
  if (score >= 50) return { grade: 'sankaku', label: '三角', emoji: '🔺' };
  return { grade: 'batsu', label: 'バツ', emoji: '❌' };
}

/**
 * バッジレベルを計算する
 */
export function getBadgeLevel(correctCount) {
  if (correctCount >= 300) return { level: 'gold', label: '金の漢字マスター', color: '#FFD700' };
  if (correctCount >= 150) return { level: 'silver', label: '銀の漢字マスター', color: '#C0C0C0' };
  if (correctCount >= 50) return { level: 'bronze', label: '銅の漢字マスター', color: '#CD7F32' };
  return { level: 'none', label: '見習い', color: '#94a3b8' };
}
