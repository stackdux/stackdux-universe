"use client";
import { useState, useTransition, useId } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CirclePlay, LoaderCircle } from "lucide-react";
import { GitHub } from "./layout";
import { Button } from "./ui/button";
import { parseLogin } from "@/features/github/model";
export function Search({ compact = false }: { compact?: boolean }) {
  const router = useRouter(),
    id = useId();
  const [pending, start] = useTransition();
  const [error, set] = useState(false);
  function go(value: string) {
    const login = parseLogin(value);
    if (!login) {
      set(true);
      return;
    }
    set(false);
    start(() => router.push("/u/" + login));
  }
  return (
    <form
      className={compact ? "lookup compact" : "lookup"}
      onSubmit={(e) => {
        e.preventDefault();
        go(String(new FormData(e.currentTarget).get("login")));
      }}
      noValidate
    >
      {pending && (
        <div role="status" className="launching">
          <i />
          Mapping your universe…
        </div>
      )}
      <label className="field">
        <GitHub size={23} />
        <input
          aria-label="GitHub username or profile URL"
          aria-invalid={error}
          aria-describedby={error ? id : undefined}
          name="login"
          maxLength={120}
          autoComplete="off"
          spellCheck="false"
          placeholder="Enter your GitHub username"
          onChange={() => set(false)}
        />
      </label>
      {error && (
        <p role="alert" id={id}>
          Enter a valid GitHub username or profile URL.
        </p>
      )}
      <div className="ctas">
        <Button size="lg" disabled={pending}>
          {pending ? (
            <>
              Launching… <LoaderCircle className="animate-spin" size={18} />
            </>
          ) : (
            <>
              Explore My Universe <ArrowRight size={19} />
            </>
          )}
        </Button>
        {!compact && (
          <Button
            size="lg"
            type="button"
            disabled={pending}
            variant="outline"
            onClick={() => go("naminc")}
          >
            <CirclePlay size={19} />
            Explore Demo
          </Button>
        )}
      </div>
    </form>
  );
}
