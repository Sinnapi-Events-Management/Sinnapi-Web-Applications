/**
 * Renders schema.org JSON-LD in a `<script type="application/ld+json">`.
 *
 * `<` is escaped so text from the database (a biography, an event title) can
 * never close the script tag and inject markup. `undefined` fields are dropped
 * by `JSON.stringify`, so builders can leave optional properties unset.
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
