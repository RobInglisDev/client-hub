import { startTransition, type FormEvent } from "react";

/**
 * Sends a form to a useActionState action without React's automatic form reset,
 * so the fields keep what was typed when the server sends back an error.
 */
export function submitWithoutReset(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}
