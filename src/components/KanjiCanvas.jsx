import { useRef, useState, useCallback, useEffect, useImperativeHandle, forwardRef } from 'react';

const KanjiCanvas = forwardRef(function KanjiCanvas({
  size = 300,
  onDrawChange,
  disabled = false,
  guideKanji = null, // なぞり書き用：背景に薄く表示する漢字
}, ref) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokes, setStrokes] = useState([]);
  const [currentStroke, setCurrentStroke] = useState([]);

  // 親からclear/getImageを呼べるようにする
  useImperativeHandle(ref, () => ({
    clear() {
      setStrokes([]);
      setCurrentStroke([]);
    },
    hasContent() {
      return strokes.length > 0;
    },
    // Canvas内容をbase64 PNG (data prefix なし) で返す
    getImageBase64() {
      const canvas = canvasRef.current;
      if (!canvas || strokes.length === 0) return null;

      // 書いた部分だけの画像を作成（白背景）
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const ctx = exportCanvas.getContext('2d');

      // 白背景
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

      // ストロークを描画
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of strokes) {
        if (stroke.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      }

      const dataUrl = exportCanvas.toDataURL('image/png');
      return dataUrl.replace(/^data:image\/png;base64,/, '');
    },
    getStrokes() {
      return strokes;
    },
  }));

  const getPos = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const drawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 白背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // マス目（十字の点線）
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 外枠
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

    // なぞり書き用ガイド漢字（背景に薄く表示）
    if (guideKanji) {
      ctx.save();
      ctx.fillStyle = 'rgba(180, 180, 180, 0.25)';
      ctx.font = `bold ${Math.round(canvas.width * 0.75)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(guideKanji, canvas.width / 2, canvas.height / 2);
      ctx.restore();
    }

    // ユーザーのストローク
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      ctx.stroke();
    }

    // 現在描画中のストローク
    if (currentStroke.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(currentStroke[0].x, currentStroke[0].y);
      for (let i = 1; i < currentStroke.length; i++) {
        ctx.lineTo(currentStroke[i].x, currentStroke[i].y);
      }
      ctx.stroke();
    }
  }, [strokes, currentStroke, guideKanji]);

  useEffect(() => {
    drawAll();
  }, [drawAll]);

  useEffect(() => {
    onDrawChange?.(strokes.length > 0);
  }, [strokes.length, onDrawChange]);

  const handleStart = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    setIsDrawing(true);
    const pos = getPos(e);
    setCurrentStroke([pos]);
  }, [getPos, disabled]);

  const handleMove = useCallback((e) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();
    const pos = getPos(e);
    setCurrentStroke(prev => [...prev, pos]);
  }, [isDrawing, getPos, disabled]);

  const handleEnd = useCallback((e) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();
    setIsDrawing(false);
    if (currentStroke.length >= 2) {
      setStrokes(prev => [...prev, currentStroke]);
    }
    setCurrentStroke([]);
  }, [isDrawing, currentStroke, disabled]);

  const undo = useCallback(() => {
    setStrokes(prev => prev.slice(0, -1));
  }, []);

  const clear = useCallback(() => {
    setStrokes([]);
    setCurrentStroke([]);
  }, []);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ touchAction: 'none' }}>
        <canvas
          ref={canvasRef}
          width={size}
          height={size}
          className="rounded-lg shadow-md cursor-crosshair"
          style={{ width: `${size}px`, height: `${size}px`, touchAction: 'none' }}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
        />
      </div>
      {!disabled && (
        <div className="flex gap-2">
          <button
            onClick={undo}
            disabled={strokes.length === 0}
            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded text-sm disabled:opacity-40"
          >
            1画もどす
          </button>
          <button
            onClick={clear}
            disabled={strokes.length === 0}
            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded text-sm disabled:opacity-40"
          >
            全部消す
          </button>
        </div>
      )}
    </div>
  );
});

export default KanjiCanvas;
