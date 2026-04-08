# Sample Data

This directory collects evaluator-friendly synthetic assets for local demos.
All files here are safe to keep in a public repository.

Included files:

- `kakao-chat-sample.txt`
  - Kakao export text sample with uneven day-by-day message volume.
- `kakao-chat-sample.csv`
  - CSV version of the same synthetic conversation.
- `kakao-photo-sample-2025-03-05.jpg`
  - JPEG photo sample matched to the photo message on `2025-03-05`.
- `kakao-photo-sample-2025-03-12.jpg`
  - JPEG photo sample matched to the photo message on `2025-03-12`.

Conversation shape:

- Date range: `2025-03-01` to `2025-03-24`
- Lowest-volume day: `5` messages
- Highest-volume day: `205` messages
- Total dates: `24`
- The two JPEG samples use EXIF capture dates that match dates present in the chat.

Image sources:

- `fixtures/photos/txt-photo/photo-01.svg`
- `fixtures/photos/txt-photo/photo-02.svg`
