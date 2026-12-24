# SchemaScout

**Software engineering** · Learn a JSON Schema from one batch of records and spot changes in the next.

![Validation report showing four issues in two records, including a missing nested name](./preview.png)

**[Download app ZIP](https://github.com/bini804/SchemaScout/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a browser. The app runs offline.

> **Try it** — Switch to **Allow additions**. The region warning disappears, while the three other issues remain.

## Run

Open index.html in a modern browser. No packages or server required. Run `node --test test.cjs` with Node 20+ for the inference and validation tests.

## Experiment

1. Audit the built-in batches. One incoming record passes. Two fail with four findings, including a numeric tag and a missing nested name.
2. Choose Allow additions. The extra region field is accepted and three findings remain.
3. Try valid data copies the reference into the incoming editor. All three records pass. Edit a type and run the audit again.
4. Export the schema to validate individual records in another tool. Export report includes the schema, pass flags and all findings, even when the GUI limits the display to 100.

## Implementation

engine.js groups fields across observed objects, recurses through pooled array elements and combines alternative types. An observed decimal widens the integer type to number. A field is required only if every observed object at that level contains it. Null and absent fields are distinct. A reference array containing no items leaves the item type unconstrained.

Diagnostics use zero-based JSON Pointer paths. For example, /1/tags/1 identifies the second tag on the second incoming record. Tildes and slashes in keys are escaped. Field names are stored in Maps or prototype-free objects.

The validator implements only the subset it generates. It cannot infer business constraints, dates, ranges or arbitrary schema keywords. JSON.parse keeps the last duplicate key. Use strings for identifiers outside the safe integer range. Each editor accepts up to 500 objects and 50,000 characters, with nesting limited to 15 levels. Processing stays local. Exported schemas may expose internal field names.

app.js manages the two editors, reports and downloads. Tests include mixed types, nested objects, reserved names, escaped keys, optional fields and strict versus permissive mode.
