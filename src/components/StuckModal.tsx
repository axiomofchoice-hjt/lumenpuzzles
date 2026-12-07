import { Undo2 } from 'lucide-react';
import { Modal } from './Modal';

interface StuckModalProps {
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
}

export function StuckModal({ canUndo, onUndo, onClose }: StuckModalProps) {
  return (
    <Modal
      labelledBy="stuck-title"
      className="stuck-modal"
      dismissible
      showClose={false}
      onClose={onClose}
    >
      <span className="eyebrow stuck-modal__eyebrow">NO MOVES</span>
      <h2 id="stuck-title">没有可点的方块了。</h2>
      <p>
        棋盘上还有方块，但都已经熄灭。
        这个局面无法继续，撤销一步再试试；也可以点窗外关闭弹窗，使用下方的撤销和重来。
      </p>
      <div className="stuck-modal__actions">
        {canUndo ? (
          <button type="button" className="button button--primary" onClick={onUndo}>
            <Undo2 size={16} />
            撤销一步
          </button>
        ) : null}
      </div>
    </Modal>
  );
}
