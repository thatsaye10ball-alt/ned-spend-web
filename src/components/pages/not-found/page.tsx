import { ButtonLink } from "./components/button-link";

/**
 * TODO: Customize this 404 page to match workspace brand styling.
 * Update the layout, messaging, and button styles.
 */
export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-ploy-background-primary text-ploy-text-primary flex items-center justify-center">
      <div className="text-center space-y-6 px-6">
        <h1 className="font-heading typography-heading text-4xl md:text-6xl lg:text-7xl">
          404
        </h1>
        <p className="text-lg md:text-xl lg:text-2xl text-ploy-text-secondary max-w-md mx-auto">
          This page doesn't exist.
        </p>
        <ButtonLink href="/" className="mt-4">
          Go home
        </ButtonLink>
      </div>
    </div>
  );
}
