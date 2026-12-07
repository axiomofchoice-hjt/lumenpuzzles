import { RotateCcw, Undo2, Home } from 'lucide-react';
import { Modal } from './Modal';

interface StuckModalProps {
  canUndo: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function StuckModal({ canUndo, onUndo, onRestart, onHome }: StuckModalProps) {
  return (
    <Modal labelledBy="stuck-title" className="stuck-modal" dismissible={false} showClose={false}>
      <span className="eyebrow stuck-modal__eyebrow">NO MOVES</span>
      <h2 id="stuck-title">没有可点的方块了。</h2>
      <p>
        棋盘上还有方块，但都已经熄灭。
        这个局面无法继续，撤销一步再试试。
      </p>
      <div className="stuck-modal__actions">
        {canUndo ? (
          <button type="button" className="button button--primary" onClick={onUndo}>
            <Undo2 size={16} />
            撤销一步
          </button>
        ) : null}
        <button type="button" className={canUndo ? 'button button--ghost button--small' : 'button button--primary'} onClick={onRestart}>
          <RotateCcw size={15} />
          重新开始
        </button>
        <button type="button" className="button button--ghost button--small" onClick={onHome}>
          <Home size={15} />
          返回关卡
        </button>
      </div>
    </Modal>
  );
}
