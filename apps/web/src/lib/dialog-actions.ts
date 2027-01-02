/** A row of buttons at the end of a form that isn't the last thing in a dialog. */
export const formActionsClass =
  "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_button]:w-full sm:[&_button]:w-auto";

/**
 * The buttons that close a `Modal`. They stay at its bottom edge while a long dialog scrolls, and the
 * fade over the gap above them shows that there is more. The negative margins undo `Modal`'s padding, and
 * the scroll ones its scroll padding, so that focusing a button doesn't scroll the dialog.
 */
export const dialogActionsClass = `${formActionsClass} **:-scroll-mb-32 sm:**:-scroll-mb-20 sticky bottom-0 z-10 -mx-5 -mb-5 bg-background-primary-default px-5 pb-5 before:pointer-events-none before:absolute before:-z-1 before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-background-primary-default before:to-transparent`;
