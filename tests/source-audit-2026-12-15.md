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


## Другий прохід: 15.12.2026

Повторний мережевий аудит [49515363391](https://github.com/Siren-Se/phoenix-academy-365/actions/runs/49515363391): 493 URL, 394 reachable, 91 access_limited, 1 destination_review, 5 network_unverified, 2 server_error. Не зафіксовано 404/410. Не ототожнювати автоматичну заборону з відсутністю матеріалу.

### ДСНС

Усі п'ять сторінок ідентифіковано за офіційними веб-результатами; оригінальні адреси залишено. Це підтвердження наявності опублікованих матеріалів, не незалежне тестування їх доставки на кожному пристрої. Повний методичний аудит рекомендацій не виконано.
- https://bezpeka.dsns.gov.ua/contacts
- https://bezpeka.dsns.gov.ua/materials/minna-bezpeka-pislya-obstrilu-shcho-potribno-znaty
- https://bezpeka.dsns.gov.ua/materials/pravyla-povedinky-pid-chas-povitryanoyi-tryvohy
- https://bezpeka.dsns.gov.ua/materials/shcho-robyty-yakshcho-vyyavyly-minu-abo-inshyy-vybukhonebezpechnyy-predmet
- https://bezpeka.dsns.gov.ua/materials/yak-obraty-ukryttya-u-razi-povitryanoyi-tryvohy

### The Met

Відкрито 20 точних музейних карток і звірено назви, періоди й датування там, де їх наводить заняття; усі відповідають предметам у коді. Правила музею: https://www.metmuseum.org/hubs/open-access . Для 8 археологічних предметів, 2 ілюстрацій йоги та папірусу Науні перевірено позначку Public Domain на музейних картках. Це не підтверджує права на всі інші фото, точний ID кожного файлу зображення, фактичне завантаження або права на сторонні матеріали.

День 5:
- табличка обліку: https://www.metmuseum.org/art/collection/search/327385
- індська печатка: https://www.metmuseum.org/art/collection/search/324062
- циліндрична печатка: https://www.metmuseum.org/art/collection/search/326721
- цун: https://www.metmuseum.org/art/collection/search/72376
- бі: https://www.metmuseum.org/art/collection/search/49371
- посудина гуань: https://www.metmuseum.org/art/collection/search/44722
- палітра-риба: https://www.metmuseum.org/art/collection/search/571002
- крем'яний ніж: https://www.metmuseum.org/art/collection/search/552170

Йога 1.1:
- табір йогів: https://www.metmuseum.org/art/collection/search/37880
- Крішна з аскетом: https://www.metmuseum.org/art/collection/search/38022

День 12:
- Хатшепсут: https://www.metmuseum.org/art/collection/search/544849
- остракон Сеті II: https://www.metmuseum.org/art/collection/search/545194
- модель зерносховища: https://www.metmuseum.org/art/collection/search/545281
- лист Хеканахта: https://www.metmuseum.org/art/collection/search/545445
- папірус Науні: https://www.metmuseum.org/art/collection/search/548344
- папірус Хенеттауї: https://www.metmuseum.org/art/collection/search/551785
- папірус Імхотепа: https://www.metmuseum.org/art/collection/search/551786
- амулет Ісіди, Гора та Нефтіди: https://www.metmuseum.org/art/collection/search/552764
- суд Осіріса: https://www.metmuseum.org/art/collection/search/557657
- остракон Меретсегер: https://www.metmuseum.org/art/collection/search/561347

### Наукові посилання

- AAP, Effective Discipline (2018): DOI 10.1542/peds.2018-3112, альтернативний бібліографічний запис https://pubmed.ncbi.nlm.nih.gov/30397164/; замінено структуроване посилання в лекції 4.
- ManyBabies4: DOI 10.1111/desc.13581, https://pubmed.ncbi.nlm.nih.gov/39600132/; у картці дослідження лекції 5 використано той самий бібліографічний запис, що в основному коментарі.
- Метааналіз Kluger та ін. підтверджено також на сторінці видавця https://link.springer.com/article/10.1007/s10869-023-09897-5 ; університетський запис збережено. Simons & Levin підтверджено за https://experts.illinois.edu/en/publications/failure-to-detect-changes-to-people-during-a-real-world-interacti/ ; збережено.

Залишається перевірити інші адреси з обмеженнями, зокрема музейні статті, окремі зображення, DOI, мережеві помилки та ліцензії стороннього контенту. Не вважати всі 493 матеріали науково перевіреними. Зміни в лекціях 4 і 5 не змінюють навчальні завдання, бали чи переклад; версія кешу кандидатного релізу 151 збережена.
