import {css, keyframes} from '@emotion/react';
import {toast} from 'react-toastify';
import cart from 'src/assets/icons/cart-notification.svg';
import trash from 'src/assets/icons/cart-undo.svg';
import {cartQuery, getItems, setItem} from 'src/queries/cart.query.ts';
import {queryClient} from 'src/queryClient.ts';
import {theme} from 'src/theme.ts';

export const dismissCartNotification = (id: number) =>
  toast.dismiss(`cart-${id}`);

export function showCartNotification(id: number, name: string, price: number) {
  toast(
    ({closeToast, isPaused, toastProps}) => (
      <div css={notification}>
        <span>
          <img src={cart} alt="" />
        </span>
        <div>
          <p title={name}>{name}</p>
          <small>Додано до кошика · {price} грн</small>
        </div>
        <button
          type="button"
          aria-label="Скасувати додавання товару"
          onClick={() => {
            const item = getItems()[id];
            if (item) {
              queryClient.setQueryData(
                cartQuery.queryKey,
                setItem(id, item.price, item.count - 1),
              );
            }
            closeToast();
          }}>
          <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
            <circle
              cx="24"
              cy="24"
              r="23"
              fill="none"
              stroke="white"
              strokeWidth="2"
              pathLength="100"
              strokeDasharray="100"
              transform="rotate(-90 24 24)"
              style={{
                animationDuration: `${toastProps.autoClose}ms`,
                animationPlayState: isPaused ? 'paused' : 'running',
              }}
              onAnimationEnd={() => closeToast()}
            />
          </svg>
          <img src={trash} alt="" />
        </button>
      </div>
    ),
    {
      toastId: `cart-${id}`,
      position: 'bottom-center',
      autoClose: 4000,
      closeButton: false,
      customProgressBar: true,
      style: {
        width: 360,
        minHeight: 0,
        maxWidth: 'calc(100vw - 32px)',
        padding: 0,
        boxShadow: 'none',
        background: 'transparent',
      },
    },
  );
}

const countdown = keyframes`
  from { stroke-dashoffset: 0; }
  to { stroke-dashoffset: -100; }
`;

const notification = css`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 20px;
  border-radius: 8px;
  background: ${theme.colors.accent};
  color: ${theme.colors.textWhite};
  font: 600 16px/1.2 ${theme.fontFamily};

  > div {
    flex: 1;
    min-width: 0;
  }

  p {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  small {
    font-weight: 500;
  }

  span,
  button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
  }

  img {
    width: 18px;
  }

  span {
    width: 34px;
    height: 34px;
    background: ${theme.colors.container};
    border: 1px solid ${theme.colors.stroke};
    border-radius: 8px;
  }

  button {
    width: 44px;
    height: 44px;
    border: 0;
    background: transparent;
    cursor: pointer;

    svg,
    img {
      grid-area: 1 / 1;
    }

    circle {
      animation: ${countdown} linear forwards;
    }

    img {
      box-sizing: content-box;
      padding: 7px;
      background: #f9d5d1;
      border-radius: 50%;
    }
  }

  @media (max-width: 480px) {
    margin-bottom: 16px;
  }

  @media (max-width: 470px) {
    padding: 6px 12px;
    gap: 8px;
    font-size: 14px;
  }
`;
