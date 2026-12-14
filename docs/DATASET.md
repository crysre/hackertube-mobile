# Publisher export

Inspected the ZIP served by the publisher on 14 December 2026. Its DATA.md dates the export to 31 October 2026 and describes 6,454 videos and 39,834 mention pairs. Files live under hackertube-data/. No archive is bundled with this app.

| File                                  | Mapping                                                                                                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| videos.jsonl                          | vid is the video key. Preserve score independently from hn.recommenders and keep the full hn object. Map tags to topics, primary_topic separately, categories to many-to-many associations and quote to JSON. |
| mentions.jsonl                        | Composite key of vid and hn_comment_id. Preserve hn_url, cleaned text, story, month, author, stance, quote and explanation.                                                                                   |
| taxonomy.json                         | Versioned areas with nested categories including stable IDs and descriptions.                                                                                                                                 |
| related.jsonl                         | Directed edges from vid to related[].vid, weighted by shared_recommenders.                                                                                                                                    |
| embeddings.npy and embedding_ids.json | Join 384-dimensional vector rows by position in the ID array.                                                                                                                                                 |
| DATA.md                               | Publisher's field definitions, reuse terms and metadata exclusions.                                                                                                                                           |

Channel display names are the only source channel identifier. Duration and publication time require independent enrichment. Unknown playback availability is explicit.

Credit HackerTube and open-index/hacker-news. The database is released under ODC-By 1.0. HN comments remain their authors’ work, and titles and channel names belong to their creators. Fieldnotes is independent of HackerTube, Hacker News, Y Combinator, Andrej Karpathy and YouTube.

[Publisher and download](https://hackertube.org/about) · [Source HN archive](https://huggingface.co/datasets/open-index/hacker-news) · [Licence](https://opendatacommons.org/licenses/by/1-0/).

Verified archive SHA-256: c61bd220d1f3899152f63e6b159eece612f4da49727cc9e970bebba70279892e. All 6,454 video IDs are distinct. Pull quotes are missing on 940 videos. The NumPy header specifies 6,454 rows of 384 little-endian float16 values.

## Publishing a release

The importer expects the extracted publisher directory. It fingerprints all seven named files in a fixed order, including filenames, lengths and bytes. This content digest survives ZIP recompression. The SHA-256 of the compressed archive above is an independent verification value.

Validation checks row types, natural keys, source links, taxonomy membership, graph references and the float16 matrix layout. The import command reports duplicate source rows, invalid records and per-table batch counts. Conflicting duplicate records and invalid references abort publication. The original release validates with zero invalid or duplicate video, mention and related-source records.

On publication the importer takes a database lock, checks the active digest and writes batches of 200 inside one transaction. A changed export replaces the previous catalogue snapshot, including removal of videos and associations absent from the new release. Existing videos retain their enrichment columns. An identical snapshot skips publication. Failed writes roll back automatically. Keep a Neon branch or database backup when a previous catalogue must remain available; version records track provenance, not historical rows.
