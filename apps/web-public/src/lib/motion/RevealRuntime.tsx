import { REVEAL_SCRIPT } from './reveal';

/**
 * Renders the reveal runtime as a parser-blocking inline script. Must be the
 * last child of <body> so every server-rendered `[data-reveal]` element exists
 * when it runs — see `./reveal` for the full rationale.
 */
export default function RevealRuntime() {
  return <script id="sinnapi-reveal" dangerouslySetInnerHTML={{ __html: REVEAL_SCRIPT }} />;
}
