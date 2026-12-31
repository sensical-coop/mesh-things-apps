import { Input } from "@mtt/ui/vendor/shadcn/input";
import { RiEyeLine, RiEyeOffLine } from "@remixicon/react";
import { useState } from "react";
import type { ComponentProps, ReactElement } from "react";
import { useIntl } from "react-intl";

type AuthInputProps = Omit<ComponentProps<typeof Input>, "className">;

/** The console's input, as tall as a finger. A password can be shown. */
export function AuthInput(props: AuthInputProps): ReactElement {
  return props.type === "password" ? <PasswordInput {...props} /> : <Input {...props} className="h-11" />;
}

function PasswordInput(props: AuthInputProps): ReactElement {
  const { formatMessage } = useIntl();
  const [shown, setShown] = useState(false);
  const Icon = shown ? RiEyeOffLine : RiEyeLine;
  return (
    <div className="relative">
      {/* Shown, it is a text field: a browser's spellcheck can send that to its servers. */}
      <Input
        {...props}
        type={shown ? "text" : "password"}
        spellCheck={false}
        autoCapitalize="none"
        className="h-11 pr-12"
      />
      <button
        type="button"
        className="absolute inset-y-0 inset-e-0 flex w-11 items-center justify-center rounded-lg text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
        aria-controls={props.id}
        aria-label={
          shown
            ? formatMessage({ id: "common.password.hide", defaultMessage: "Hide password" })
            : formatMessage({ id: "common.password.show", defaultMessage: "Show password" })
        }
        onClick={() => setShown(!shown)}
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}
