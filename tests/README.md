# Перевірка PHOENIX Academy

## Перед публікацією

1. Працювати з кандидатною версією коду; запускати `node tests/run.cjs` (Node.js 22).
2. Для нового заняття перевірити фактичний серверний ключ, кількість варіантів і правила оцінювання. Лише після цього синхронізувати `tests/exam-contract.json` із сервером та підключити заняття в індексі. Контракт не містить секретів: відповіді тренувальних іспитів уже публічні. Не використовувати його для закритих сертифікаційних завдань.
3. Для зміни бази даних окремо перевірити RLS, заборону прямого редагування балів, доступ власниці, експорт, видалення та сумісність API. Використовувати тестові записи в транзакції з rollback, не змінювати реальні результати учнів.
4. Перевірити мобільний інтерфейс у Safari та звичайному браузері: прямі посилання, авторизація, повторний вхід, відновлення мережі, пошук і перехід до розділу, закладки, форму допомоги й зовнішні ілюстрації.

## Автоматичний запуск

Workflow `.github/workflows/test.yml` виконує тести на push до main, pull request до main і при ручному запуску. Для нього не потрібні ключі Supabase, облікові дані Telegram або доступ до реальних навчальних записів. Дозвіл workflow: лише читання репозиторію.

Локальний набір тестує синтаксис, статичні маршрути, контракти навчальних матеріалів, іспити модулів у спрощеному DOM, результати, ранги, локальну чергу, закладки, пошук і наявність елементів допомоги. Це регресійні перевірки, а не повне браузерне тестування чи аудит захисту бази.

## Межі автоматизації

Поточний GitHub Pages не переналаштовано. Звичайний push до main може запустити публікацію паралельно з тестами. Щоб зробити перевірку обов'язковою до публікації, потрібні захищена гілка з обов'язковими статусами або окремий workflow розгортання після успішних тестів. Не перемикати налаштування Pages без перевірки маршруту авторизації.


## Public references

`node tests/source-inventory.cjs` lists distinct public HTTPS candidates; `--summary` is also run on CI. This is an offline inventory, not a network availability or source-quality test. It excludes donation, auth and API endpoints and may contain base URLs. Review individual destinations separately. Catalog route checks cover registered modules and university unit slugs; mobile checks include keyboard bypass navigation.

## User journey checks
`node tests/user-journeys.cjs` runs Chromium/WebKit guest, synthetic auth/account isolation and owner dashboard tests, plus Chromium service-worker offline/reconnect. The fixture replaces the Supabase import in test browsers and never reaches production or Telegram. Synthetic owner statistics do not establish live totals or real OAuth correctness. Existing cloud tests exercise isolated simulated devices. Real Telegram authentication and live multi-device acceptance still require a test account and manual confirmation.

## Expanded public-reference audit (release 150)
The inventory now covers all currently published Yale translation and supplement modules, plus program, mission and original-course content modules. The inventory regression rejects missing published Yale modules and known references; sentence punctuation is stripped from candidate URLs without removing balanced DOI parentheses. It remains a static inventory: dynamic destinations not recognized by existing resolvers, URL fragments, actual content/attribution, and external media playback need additional review. The read-only availability workflow may run on a candidate PR; it makes bounded public HTTPS requests, excludes sensitive endpoints, and distinguishes 404/410 from access restrictions, network errors and image media-type mismatch. A 2xx response alone is not a scientific or licensing validation. No automatic replacement or removal based on status alone.
