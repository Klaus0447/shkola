# Школа по задачи – публикуване (GitHub Pages + Firebase)

GitHub Pages хоства само статични файлове, затова за вход с Google и база данни ползваме безплатния **Firebase** (план Spark, без карта).

## 1. Firebase
1. Влез в https://console.firebase.google.com с Google акаунта си → **Add project** (Google Analytics можеш да изключиш).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable** (избери имейл за поддръжка → Save).
3. **Build → Firestore Database → Create database** → режим **Production** → избери регион (напр. `eur3`).
4. **Project settings (зъбчатката) → Your apps → иконата `</>` (Web)** → дай име → **Register app**. Копирай `apiKey`, `authDomain`, `projectId`, `appId`.
5. Отвори `firebase-config.js` и ги постави. Смени и `ADMIN_EMAIL` с **твоя Google имейл** (ти ще си админ).
6. Отвори `firestore.rules`, смени `tvoi.email@gmail.com` със същия имейл. После във Firebase: **Firestore → Rules** → постави съдържанието на файла → **Publish**.

## 2. GitHub
1. https://github.com → **New repository** (напр. `shkola`), Public.
2. **Add file → Upload files** → качи съдържанието на папката (`index.html`, `app.js`, `firebase-config.js`, `robots.txt`, `sitemap.xml`; `firestore.rules` и този файл по желание) → **Commit**.
3. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**. След 1–2 минути сайтът е на `https://USERNAME.github.io/shkola/`.
4. Замени `USERNAME` и `REPO` в `index.html` (canonical), `robots.txt` и `sitemap.xml` с реалните.

## 3. Разреши домейна за вход
Firebase → **Authentication → Settings → Authorized domains → Add domain** → `USERNAME.github.io`. Без това входът с Google дава грешка.

## 4. Да се намира в Google
1. https://search.google.com/search-console → **Add property → URL prefix** → адреса на сайта.
2. Потвърди с HTML тага (разкоментирай реда `google-site-verification` в `index.html`) и пусни отново файла в GitHub.
3. В Search Console → **Sitemaps** → добави `sitemap.xml`; в **URL inspection** натисни **Request indexing**.
Google ще индексира само началната страница (останалото е зад вход). Появяването в търсенето отнема от дни до седмици.

## 5. Ползване
- Влез с твоя Google акаунт → виждаш таб **Админ**: създай школи, добавяй регистрирани участници с отметки, качвай файл със задачи.
- Участниците влизат с Google, избират име, ти ги вкарваш в школа.
- Формат на файла: `1. Условие...` / `Отговор: ...` / `Точки: 10/5`.

## Сигурност – честно
- Правилата на сървъра гарантират: задачите и класирането се виждат само от членовете на школата и админа; верните отговори не се четат от никого освен теб; точките за верен отговор и ограничението от 2 опита се проверяват от сървъра.
- Слабости: участник с технически умения може да налучква отговор през API-то, защото безплатният план няма сървърен код. Също баланс/покупки в магазина са доверени на клиента (само козметика). Пълна защита изисква Cloud Functions (платен план Blaze).
- Имената на всички регистрирани са видими за вписани потребители.
- `apiKey` в конфигурацията не е тайна; защитата е в правилата.
