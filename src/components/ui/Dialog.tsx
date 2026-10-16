'use client';

/**
 * Groasis — Dialog modal (port de `pages/feedback/dialog.html` de
 * showcase-port, demos 652-simple + 653-alerts).
 *
 * Estructura del port intacta (`dialog-backdrop` + `dialog-container` >
 * `dialog-paper` > `dialog-title`/`dialog-content`/`dialog-actions`, transición
 * Fade de 652); foco atrapado, Escape y cierre afuera los da la primitiva
 * `@base-ui/react` Dialog. Sin `keepMounted`: al cerrar se desmonta
 * (como el asset por defecto). Piel Groasis en `port.css`.
 */

import { Dialog as BaseDialog } from '@base-ui/react';
import { IconButton } from '@/components/ui/IconButton';
import { CloseIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Id para `aria-labelledby` (lo genera el consumidor). */
  titleId: string;
  title: React.ReactNode;
  children: React.ReactNode;
  /** Ancho máx del paper (652 simple → xs). */
  width?: 'xs' | 'sm';
  className?: string;
  /**
   * El título sigue siendo obligatorio aunque no se vea: es lo que nombra el
   * diálogo para el lector de pantalla (`aria-labelledby`). Con `true` se
   * oculta visualmente en vez de eliminarse.
   *
   * Es lo que permite un modal sin título a la vista sin perder el nombre
   * accesible — y además **cambia con el estado**, que es lo que hace que un
   * modal de varios pasos no le muestre al usuario "Entrar" mientras está
   * creando la cuenta.
   */
  hideTitle?: boolean;
  /**
   * Apaga el cierre (X). Es un estado de **espera**: el modal de auth lo usa
   * mientras hay un popup de OAuth en vuelo, porque cerrarlo dejaría al popup
   * sin contraparte y al usuario esperando un resultado que nadie le muestra.
   * Sólo apaga la X — `Escape` y el click en el fondo los limita el consumidor,
   * que es quien sabe si puede dejar que se cierre.
   */
  closeDisabled?: boolean;
}

export function Dialog({
  open,
  onOpenChange,
  titleId,
  title,
  children,
  width = 'xs',
  className,
  hideTitle = false,
  closeDisabled = false,
}: DialogProps): React.JSX.Element {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="dialog-backdrop" />
        {/* El `dialog-container` NO es decorativo: es el que centra. El paper
            es `position: relative`, así que sin este wrapper el popup queda en
            flujo normal al final del <body> y aparece ABAJO de la página, sin
            centrado. El wrapper también le da al paper la altura de referencia
            que necesita su `max-height: calc(100% - 64px)` (scroll-paper). */}
        <div className="dialog-container">
          <BaseDialog.Popup
            className={cn(
              'dialog-paper',
              'dialog-paper--scroll-paper',
              width === 'xs' ? 'dialog-paper--width-xs' : 'dialog-paper--width-sm',
              className,
            )}
          >
            {/*
              La X es la única salida visible. Sin ella el modal sólo se cierra
              con Esc o con un click en el fondo, y en mobile no hay Esc: el
              usuario que abrió el modal a propósito se queda atrapado. Icono
              del port (la botonera del `dialog-app-bar`, demo 656-fullscreen).
            */}
            <IconButton
              className="dialog-close"
              label="Cerrar"
              size="small"
              disabled={closeDisabled}
              onClick={() => onOpenChange(false)}
            >
              <CloseIcon />
            </IconButton>
            <BaseDialog.Title
              className={cn('dialog-title', hideTitle && 'dialog-title--hidden')}
              id={titleId}
            >
              {title}
            </BaseDialog.Title>
            {children}
          </BaseDialog.Popup>
        </div>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
