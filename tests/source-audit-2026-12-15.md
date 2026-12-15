# Аудит публічних джерел · 15.12.2026

Базовий HTTP-аудит релізу 150: [GitHub Actions 49514651353](https://github.com/Siren-Se/phoenix-academy-365/actions/runs/49514651353), 493 адреси, 117 доменів, 47 файлів. 391 reachable; 88 access_limited; 8 destination_review; 6 network_unverified. Відповідей 404/410 не зафіксовано. Наявність бібліографічного запису не гарантує доступу до повного тексту, наукової правильності всіх тверджень або дозволу на відтворення.

## Вісім адрес destination_review

Оригінальні DOI звірено з бібліографічними записами університетів або PubMed. Для структурованих посилань у матеріалах застосовано наступні альтернативні адреси тих самих публікацій (не нові дослідження). Канонічний DOI збережено в цьому звіті; редакторська примітка перекладу лекції 7 з оригінальним DOI залишена без змін. Повторний HTTP-аудит необхідний.

| DOI | Альтернативний запис |
|---|---|
| 10.1007/s10509-026-04551-x | https://www.repository.cam.ac.uk/items/b6083cac-4837-407a-87a9-97bfa6af307e |
| 10.1007/s10869-023-09897-5 | https://cris.huji.ac.il/en/publications/a-meta-analytic-systematic-review-and-theory-of-the-effects-of-pe/ |
| 10.1038/nature06288 | https://pubmed.ncbi.nlm.nih.gov/18033298/ |
| 10.1038/s41380-022-01661-0 | https://pubmed.ncbi.nlm.nih.gov/35854107/ |
| 10.1038/s41380-023-02095-y | https://pubmed.ncbi.nlm.nih.gov/37322065/ |
| 10.1038/s41380-024-02460-5 | https://pubmed.ncbi.nlm.nih.gov/38374357/ |
| 10.1038/s41583-024-00903-0 | https://pubmed.ncbi.nlm.nih.gov/39762413/ |
| 10.3758/BF03208840 | https://experts.illinois.edu/en/publications/failure-to-detect-changes-to-people-during-a-real-world-interacti/ |

Виправлено атрибуцію у Космосі 1.3: Max Pettini і Ryan Cooke, а не лише Cooke; Astrophysics and Space Science 371, 20 (2026). Підтвердження: https://link.springer.com/article/10.1007/s10509-026-04551-x.

## Шість адрес network_unverified

Знайдено відповідні сторінки за точними адресами у веб-пошуку: https://hyp.soas.ac.uk/chapters/ ; https://persci.mit.edu/gaz/publications/gazzan.dir/gazzan.htm ; https://www.unesco.org/en/legal-affairs/recommendation-ethics-artificial-intelligence ; https://www.unesco.org/mil4teachers/en/module4/unit1 ; https://www.unesco.org/mil4teachers/en/module4/unit5 ; https://www.unesco.org/mil4teachers/en/toolkit-media/indicators-summary . Збережено без змін: це не підтвердження успішного HTTP-запиту в браузері учасника. Для них потрібна повторна перевірка доступності.

## Решта обмежень

88 адрес access_limited, зокрема 39 The Met, 15 DOI, 5 ДСНС, 4 Wikimedia, 4 Council of Europe, решта на інших доменах. Не вважати 401/403/429 доказом відсутності джерела. Пріоритет: українські ресурси безпеки, музейні ілюстрації, DOI та обмежені видавничі сторінки. Перевіряти відповідність за бібліографією, альтернативним офіційним записом, правами використання й, де доречно, у звичайному браузері. Не обходити контроль доступу.

## Стан

Реліз 151 кандидатний: змінено тільки шість навчальних JS-файлів, версії їх кешування, маркер релізу та SW; без зміни оцінювання, змісту перекладів, БД чи користувацьких даних. Потрібні повторні регресійні, браузерні та мережеві тести; публікація окремим погодженням. Повний науковий, ліцензійний і редакторський аудит та 88 обмежених URL залишаються відкритими.
