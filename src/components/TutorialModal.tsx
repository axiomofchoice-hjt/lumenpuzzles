import { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import { MiniBoard } from './MiniBoard';

interface TutorialModalProps {
  mode: 'first' | 'help';
  onClose: () => void;
  onStart?: () => void;
}

const BOTH_BOARD = [
  '. . -',
  '. +* .',
  '. . .',
];

const PLUS_EFFECT = [
  '+* +* +*',
  '+* +* +*',
  '+* +* +*',
];

const MINUS_EFFECT = [
  '- - -',
  '- -* -',
  '- - -',
];

const ORDER_BOARD = [
  '+* +* +*',
  '. - .',
  '. . .',
];

export function TutorialModal({ mode, onClose, onStart }: TutorialModalProps) {
  const [step, setStep] = useState(0);
  const isLast = step === 2;

  return (
    <Modal
      onClose={onClose}
      labelledBy="tutorial-title"
      className="tutorial"
      dismissible={mode === 'help'}
      showClose={mode === 'help'}
    >
      <div className="tutorial__topline">
        <span className="eyebrow"><Sparkles size={13} /> HOW TO PLAY</span>
        <span className="tutorial__step-count">0{step + 1} / 03</span>
      </div>

      <div className="tutorial__body" key={step}>
        {step === 0 ? (
          <>
            <div className="tutorial__visual tutorial__visual--single">
              <div className="demo-stage">
                <MiniBoard rows={BOTH_BOARD} size={3} ariaHidden />
                <span className="demo-finger">点击</span>
              </div>
              <div className="demo-caption">
                <span className="legend-chip legend-chip--plus">+ 亮着</span>
                <span className="legend-chip legend-chip--dim">− 熄灭</span>
              </div>
            </div>
            <h2 id="tutorial-title">只点亮着的方块。</h2>
            <p>
              棋盘上有 <strong>+</strong> 与 <strong>−</strong> 两种方块，有些亮着，有些熄灭。
              点击亮着的方块，它就会消失。熄灭的方块不能点击。
            </p>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <div className="tutorial__visual tutorial__visual--effects">
              <div className="effect-demo">
                <MiniBoard rows={PLUS_EFFECT} size={3} ariaHidden />
                <div className="effect-demo__label">
                  <span className="sign-badge sign-badge--plus">+</span>
                  <span><strong>点亮</strong>周围 3×3</span>
                </div>
              </div>
              <div className="effect-demo">
                <MiniBoard rows={MINUS_EFFECT} size={3} ariaHidden />
                <div className="effect-demo__label">
                  <span className="sign-badge sign-badge--minus">−</span>
                  <span><strong>熄灭</strong>周围 3×3</span>
                </div>
              </div>
            </div>
            <h2 id="tutorial-title">加号点亮，减号熄灭。</h2>
            <p>
              方块消失时，会改变它周围八格的状态。<strong>+</strong> 把周围点亮，
              <strong>−</strong> 把周围熄灭。只影响仍有方块的格子。
            </p>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="tutorial__visual tutorial__visual--single">
              <div className="demo-stage demo-stage--order">
                <MiniBoard rows={ORDER_BOARD} size={3} ariaHidden />
                <span className="order-arrow order-arrow--one">1</span>
                <span className="order-arrow order-arrow--two">2</span>
                <span className="order-arrow order-arrow--three">3</span>
              </div>
              <div className="demo-caption">
                <span>你每点一块，棋盘都会改变。</span>
              </div>
            </div>
            <h2 id="tutorial-title">清空棋盘，才能通关。</h2>
            <p>
              走不通时，可以<strong>撤销</strong>一步，
              或用<strong>提示</strong>看下一步。
            </p>
          </>
        ) : null}
      </div>

      <div className="tutorial__footer">
        <div className="tutorial__dots" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} className={index === step ? 'is-active' : ''} />
          ))}
        </div>
        <div className="tutorial__actions">
          {step > 0 ? (
            <button type="button" className="button button--ghost button--small" onClick={() => setStep(step - 1)}>
              上一步
            </button>
          ) : null}
          {isLast ? (
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => {
                if (mode === 'first' && onStart) onStart();
                else onClose();
              }}
            >
              <Check size={16} />
              {mode === 'first' ? '开始游戏' : '看懂了'}
            </button>
          ) : (
            <button
              type="button"
              className="button button--primary button--small"
              onClick={() => setStep(step + 1)}
            >
              下一步
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
