const fs = require('fs');
const path = require('path');

// =====================================================
// 輔助函數：產生安全的檔名
// =====================================================

function createSafeFileName(gameName) {
    if (!gameName) return '';

    let safeName = gameName.replace(/[\\/?*"<>|]/g, '');

    if (/^\d/.test(safeName)) {
        safeName = 'game-' + safeName;
    }

    return safeName + '.html';
}

// =====================================================
// 開始執行
// =====================================================

console.log('🚀 開始智慧生成網頁 (只更新有變動的檔案)...');

// =====================================================
// 檔案路徑設定
// =====================================================

const gamesDataPath = path.join(__dirname, 'data', 'games.json');
const giftCodesDataPath = path.join(__dirname, 'data', 'gift-codes-data.json');

const detailTemplatePath = path.join(__dirname, 'templates', 'gamedetail-template.html');
const giftcodeTemplatePath = path.join(__dirname, 'templates', 'giftcodes-template.html');

const outputDir = path.join(__dirname, 'dist');

// Banner 圖片資料夾
const bannerDir = path.resolve(__dirname, '..', 'giftcodesbanner');

// 網頁圖片路徑（不帶開頭斜線）
const defaultBanner = 'giftcodesbanner/default.webp';

try {

    // =================================================
    // 讀取 JSON 與 HTML 模板
    // =================================================

    const gamesData = JSON.parse(
        fs.readFileSync(gamesDataPath, 'utf8')
    );

    const giftCodesData = JSON.parse(
        fs.readFileSync(giftCodesDataPath, 'utf8')
    );

    const detailTemplate = fs.readFileSync(
        detailTemplatePath,
        'utf8'
    );

    const giftcodeTemplate = fs.readFileSync(
        giftcodeTemplatePath,
        'utf8'
    );

    // =================================================
    // 建立輸出資料夾
    // =================================================

    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const detailOutputDir = path.join(outputDir, 'gamedetail');
    const giftcodeOutputDir = path.join(outputDir, 'giftcodes');

    if (!fs.existsSync(detailOutputDir)) {
        fs.mkdirSync(detailOutputDir, { recursive: true });
    }

    if (!fs.existsSync(giftcodeOutputDir)) {
        fs.mkdirSync(giftcodeOutputDir, { recursive: true });
    }

    // =================================================
    // 檢查 Banner 資料夾
    // =================================================

    console.log('\n======================================');
    console.log('       Banner 圖片路徑檢查');
    console.log('======================================');

    console.log(`圖片資料夾：${bannerDir}`);

    if (!fs.existsSync(bannerDir)) {
        throw new Error(`找不到 Banner 圖片資料夾：${bannerDir}`);
    }

    const defaultBannerFile = path.join(bannerDir, 'default.webp');

    if (!fs.existsSync(defaultBannerFile)) {
        throw new Error(`找不到預設圖片：${defaultBannerFile}`);
    }

    // =================================================
    // 統計資料
    // =================================================

    let changesMade = 0;
    let newGames = [];
    let updatedGames = [];

    // =================================================
    // 最新遊戲推薦
    // =================================================

    const allGameNames = Object.keys(gamesData);

    const latest10Games = allGameNames.slice(-10).reverse();

    const newGamesRecommendationHtml = latest10Games.map(recGameName => {

        const recGameInfo = gamesData[recGameName];

        const recFileName = createSafeFileName(recGameName);

        const linkPath = `../gamedetail/${encodeURIComponent(recFileName)}`;

        const logoPath = `/${recGameInfo.logo || 'images/default.jpg'}`;

        return `
            <a href="${linkPath}" class="card game-card">
                <img src="${logoPath}" alt="${recGameName}" onerror="this.onerror=null;this.src='/images/default.jpg';">
                <div class="game-title">${recGameName}</div>
            </a>
        `;

    }).join('\n');

    // =================================================
    // 逐一處理遊戲
    // =================================================

    for (const gameName in gamesData) {

        if (!Object.prototype.hasOwnProperty.call(gamesData, gameName)) {
            continue;
        }

        const gameInfo = gamesData[gameName];

        const giftCodeInfo = giftCodesData[gameName];

        const fileName = createSafeFileName(gameName);

        // =================================================
        // A. 生成遊戲詳情頁
        // =================================================

        let detailPageHtml = detailTemplate;

        detailPageHtml = detailPageHtml.replace(/{{GAME_TITLE}}/g, gameName);

        detailPageHtml = detailPageHtml.replace(
            /{{GAME_DESCRIPTION}}/g,
            gameInfo.description || ''
        );

        detailPageHtml = detailPageHtml.replace(
            /{{GAME_LOGO}}/g,
            gameInfo.logo || 'images/default.jpg'
        );

        detailPageHtml = detailPageHtml.replace(
            /{{FILE_NAME}}/g,
            encodeURIComponent(fileName)
        );

        const socialLinksHtml = Object.entries(gameInfo.social || {})
            .map(([site, url]) => `<a href="${url}" target="_blank">${site}</a>`)
            .join(' | ');

        detailPageHtml = detailPageHtml.replace(
            '{{SOCIAL_LINKS}}',
            socialLinksHtml
        );

        const productsHtml = (gameInfo.products || []).map(p => `
            <div class="product-item" data-price="${p.price}" data-name="${p.name}">
                <input type="checkbox" class="product-checkbox">
                <span class="product-name">${p.name}</span>
                <span class="product-price">${typeof p.price === 'number' ? `NT$${p.price}` : p.price}</span>
            </div>
        `).join('\n');

        detailPageHtml = detailPageHtml.replace(
            '{{PRODUCTS_LIST}}',
            productsHtml
        );

        const detailOutputPath = path.join(detailOutputDir, fileName);

        if (!fs.existsSync(detailOutputPath)) {

            fs.writeFileSync(detailOutputPath, detailPageHtml);

            if (!newGames.includes(gameName)) {
                newGames.push(gameName);
            }

            changesMade++;

        } else if (
            fs.readFileSync(detailOutputPath, 'utf8') !== detailPageHtml
        ) {

            fs.writeFileSync(detailOutputPath, detailPageHtml);

            if (!updatedGames.includes(gameName)) {
                updatedGames.push(gameName);
            }

            changesMade++;

        }

        // =================================================
        // B. 生成禮包碼頁
        // =================================================

        if (giftCodeInfo) {

            let giftcodePageHtml = giftcodeTemplate;

            giftcodePageHtml = giftcodePageHtml.replace(
                /{{GAME_TITLE}}/g,
                gameName
            );

            // -------------------------------------------------
            // 自動偵測 Banner 圖片是否存在
            // -------------------------------------------------

            const rawBannerPath = giftCodeInfo.banner || '';

            // 統一斜線格式
            const normalizedBannerPath = rawBannerPath.replace(/\\/g, '/');

            // 只取得檔名
            const bannerFileName = path.posix.basename(normalizedBannerPath);

            // 實際圖片路徑
            const bannerFilePath = bannerFileName
                ? path.join(bannerDir, bannerFileName)
                : defaultBannerFile;

            // 檢查圖片
            const imageExists = fs.existsSync(bannerFilePath);

            // 決定最終圖片路徑
            const finalBannerPath = imageExists
                ? `giftcodesbanner/${bannerFileName}`
                : defaultBanner;

            console.log(
                imageExists
                    ? `✅ ${gameName} Banner：${bannerFileName}`
                    : `⚠️ ${gameName} 找不到圖片，使用 default.webp`
            );

            // 替換模板
            giftcodePageHtml = giftcodePageHtml.replace(
                /{{BANNER_IMG}}/g,
                finalBannerPath
            );

            // -------------------------------------------------
            // 遊戲介紹
            // -------------------------------------------------

            giftcodePageHtml = giftcodePageHtml.replace(
                /{{GAME_DESCRIPTION}}/g,
                giftCodeInfo.description || '暫無遊戲介紹。'
            );

            giftcodePageHtml = giftcodePageHtml.replace(
                /{{FILE_NAME}}/g,
                encodeURIComponent(fileName)
            );

            giftcodePageHtml = giftcodePageHtml.replace(
                /{{CURRENT_YEAR}}/g,
                new Date().getFullYear()
            );

            // -------------------------------------------------
            // 兌換教學
            // -------------------------------------------------

            const howToHtml = (giftCodeInfo.howTo || [])
                .map(step => `<li>${step}</li>`)
                .join('\n');

            giftcodePageHtml = giftcodePageHtml.replace(
                '{{HOW_TO_LIST}}',
                howToHtml
            );

            // -------------------------------------------------
            // 禮包碼列表
            // -------------------------------------------------

            const codesHtml = (
                giftCodeInfo.codes &&
                giftCodeInfo.codes.length > 0
            )
                ? giftCodeInfo.codes.map(c =>
                    `<tr><td><button class="copy-button" data-code="${c.code}">${c.code}</button></td><td>${c.reward}</td></tr>`
                ).join('\n')
                : '<tr><td colspan="2">目前沒有可用的禮包碼。</td></tr>';

            giftcodePageHtml = giftcodePageHtml.replace(
                '{{GIFT_CODES_TABLE}}',
                codesHtml
            );

            // -------------------------------------------------
            // 最新遊戲推薦
            // -------------------------------------------------

            giftcodePageHtml = giftcodePageHtml.replace(
                '{{NEW_GAMES_RECOMMENDATION_HTML}}',
                newGamesRecommendationHtml
            );

            // -------------------------------------------------
            // 寫入禮包碼頁
            // -------------------------------------------------

            const giftcodeOutputPath = path.join(
                giftcodeOutputDir,
                fileName
            );

            if (!fs.existsSync(giftcodeOutputPath)) {

                fs.writeFileSync(
                    giftcodeOutputPath,
                    giftcodePageHtml
                );

                if (!newGames.includes(gameName)) {
                    newGames.push(gameName);
                }

                changesMade++;

            } else if (
                fs.readFileSync(giftcodeOutputPath, 'utf8') !== giftcodePageHtml
            ) {

                fs.writeFileSync(
                    giftcodeOutputPath,
                    giftcodePageHtml
                );

                if (!updatedGames.includes(gameName)) {
                    updatedGames.push(gameName);
                }

                changesMade++;

            }

        }

    }

    // =================================================
    // C. 執行結果
    // =================================================

    console.log('\n======================================');
    console.log('       網頁生成結果');
    console.log('======================================');

    console.log(`總共變更檔案：${changesMade}`);

    if (newGames.length > 0) {

        console.log('\n✨ 新增遊戲：');

        newGames.forEach(game => {
            console.log(`  ✨ ${game}`);
        });

    }

    if (updatedGames.length > 0) {

        console.log('\n🔄 更新遊戲：');

        updatedGames.forEach(game => {
            console.log(`  🔄 ${game}`);
        });

    }

    if (changesMade === 0) {
        console.log('所有檔案都已是最新版本，無需更新。');
    }

    console.log('\n🎉 所有頁面檢查完畢！');

} catch (error) {

    console.error('\n❌ 發生錯誤！');

    console.error(error);

}