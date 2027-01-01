"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useRef, useState } from "react";

import { errorMessage } from "@/application/errors";
import { useMoveDeal } from "@/application/use-deals";
import type { Deal } from "@/domain/deal";
import { isOpenStage, STAGE_LABELS, STAGES, type Stage } from "@/domain/stage";

import { useToast } from "../shared/toaster";
import { LostDialog } from "./lost-dialog";
import { ReopenDialog } from "./reopen-dialog";
import { WonDialog } from "./won-dialog";

/** Changes a deal's stage: Move to while it is open, Reopen while a closed one still can be. */
export function MoveToMenu({ deal }: { deal: Deal }) {
  const move = useMoveDeal();
  const notify = useToast();
  const [dialog, setDialog] = useState<"won" | "lost" | "reopen" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const picked = useRef<Stage | null>(null);
  const close = () => setDialog(null);

  function apply(stage: Stage) {
    if (stage === "won" || stage === "lost") {
      setDialog(stage);
      return;
    }
    move.mutateAsync({ id: deal.id, move: { stage } }).then(
      () => notify(`${deal.saleName} moved to ${STAGE_LABELS[stage]}.`),
      (error: unknown) => notify(errorMessage(error), "failed"),
    );
  }

  if (deal.cancelledAt) return null;

  return (
    <>
      {isOpenStage(deal.stage) ? (
        <Menu.Root modal={false}>
          <Menu.Trigger asChild>
            <button
              type="button"
              className="button"
              ref={trigger}
              aria-label={`Move ${deal.saleName} to`}
            >
              Move to
            </button>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              className="menu"
              side="top"
              align="end"
              sideOffset={4}
              // Acting once the menu has gone lets a dialog hand focus back to this button.
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                trigger.current?.focus();
                const stage = picked.current;
                picked.current = null;
                if (stage) apply(stage);
              }}
            >
              {STAGES.filter((stage) => stage !== deal.stage).map((stage) => (
                <Menu.Item
                  key={stage}
                  className="menu-item"
                  onSelect={() => {
                    picked.current = stage;
                  }}
                >
                  {STAGE_LABELS[stage]}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      ) : (
        deal.canReopen && (
          <button
            type="button"
            className="button"
            aria-label={`Reopen ${deal.saleName}`}
            onClick={() => setDialog("reopen")}
          >
            Reopen
          </button>
        )
      )}
      {dialog === "won" && <WonDialog deal={deal} onClose={close} />}
      {dialog === "lost" && <LostDialog deal={deal} onClose={close} />}
      {dialog === "reopen" && <ReopenDialog deal={deal} onClose={close} />}
    </>
  );
}
