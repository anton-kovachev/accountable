import {
  closestCenter,
  closestCorners,
  pointerWithin,
  type CollisionDetection,
} from "@dnd-kit/core";

/**
 * What a dragged card is over: the card under the pointer; in a gap, the nearest card
 * of that column; below the last card, the column itself.
 */
export const boardCollisions: CollisionDetection = (args) => {
  const pointer = args.pointerCoordinates;
  // There is no pointer when dragging with the keyboard.
  if (!pointer) return closestCorners(args);
  const within = pointerWithin(args);
  const card = within.find(({ id }) => typeof id === "number");
  if (card) return [card];
  const [column] = within;
  if (!column) return [];
  const stage = String(column.id).replace("column-", "");
  const cards = args.droppableContainers.filter(
    (each) => typeof each.id === "number" && each.data.current?.stage === stage,
  );
  const below = cards.every((each) => (args.droppableRects.get(each.id)?.bottom ?? 0) < pointer.y);
  return below ? within : closestCenter({ ...args, droppableContainers: cards });
};
