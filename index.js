
require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    Events,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    PermissionFlagsBits
} = require('discord.js');

const fs = require('fs');
const path = require('path');

// =====================================
// CẤU HÌNH TYN
// =====================================

const CATEGORIES = [
    'Ngoại tình',
    'Anime & Manga',
    'OPW',
    'Dark Romance',
    'Cổ trang',
    'Hiện đại',
    'Mafia',
    'Tổng tài',
    'Khác'
];

const MENU_IMAGE_URL = 'https://cdn.phototourl.com/anon/2026-12-30-417e5c64-2eb9-4b0a-bfc4-93ec6dec782c.gif';

const DATA_DIR = '/tmp/tyn-data';
const DATA_FILE = path.join(DATA_DIR, 'characters.json');
const SOURCE_FILE = path.join(__dirname, 'data', 'characters.json');

const COLOR = '#FF7FA7';
const PAGE_SIZE = 25;

// =====================================
// KHỞI TẠO BOT
// =====================================

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// =====================================
// DATABASE
// =====================================

// =====================================
// DATABASE
// =====================================

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
    if (fs.existsSync(SOURCE_FILE)) {
        fs.copyFileSync(SOURCE_FILE, DATA_FILE);
    } else {
        fs.writeFileSync(
            DATA_FILE,
            JSON.stringify({ characters: [] }, null, 2),
            'utf8'
        );
    }
}

function readCharacters() {
    try {
        const data = JSON.parse(
            fs.readFileSync(DATA_FILE, 'utf8')
        );

        return Array.isArray(data.characters)
            ? data.characters
            : [];
    } catch (error) {
        console.error('❌ Lỗi đọc database:', error);
        return [];
    }
}

function saveCharacters(characters) {
    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify({ characters }, null, 2),
        'utf8'
    );
}

// =====================================
// EMBED THỰC ĐƠN CHÍNH
// =====================================

function createMainEmbed() {
    const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(
            '୨୧ THỰC ĐƠN MUKBANG CHỒNG YÊU CỦA TYN TYN IU ƠI LÀ IU ୨୧'
        )
        .setDescription(
            '🍽️ Bếp TYN đã lên đèn!\n\n' +

            'Thực đơn hôm nay toàn mỹ nam cực phẩm.\n' +
            'Mời nàng chọn một anh để mukbang nhan sắc, ' +
            'ăn không hết cũng không được trả hàng! 🤣\n\n' +

            '💗 Chọn một anh, ăn cả đời hay ăn một bữa?\n' +
            '🥢 Chồng đang xếp hàng, nàng mau chọn kẻo hết suất!\n\n' +

            '୨୧ MỜI NÀNG CHỌN DANH MỤC YÊU THÍCH\n' +
            '🌸 Chín thực đơn đang chờ nàng khám phá!'
        )
        .setFooter({
            text: 'TYN Character Menu • Chúc nàng chọn được chân ái!'
        });

    if (
        MENU_IMAGE_URL.startsWith('https://') &&
        !MENU_IMAGE_URL.includes('PASTE_DIRECT_IMAGE_URL_HERE')
    ) {
        embed.setImage(MENU_IMAGE_URL);
    }

    return embed;
}

// =====================================
// MENU CHỌN DANH MỤC
// =====================================

function createCategoryMenu() {
    const menu = new StringSelectMenuBuilder()
        .setCustomId('tyn_category')
        .setPlaceholder('🌸 Mời nàng chọn danh mục')
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions(
            CATEGORIES.map(category => ({
                label: category,
                value: category,
                description: `Khám phá nhân vật ${category}`,
                emoji: '🌸'
            }))
        );

    return new ActionRowBuilder().addComponents(menu);
}

// =====================================
// EMBED DANH MỤC
// =====================================

function createCategoryEmbed(category, characters, page) {
    const totalPages = Math.max(
        1,
        Math.ceil(characters.length / PAGE_SIZE)
    );

    return new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(`୨୧ THỰC ĐƠN ${category.toUpperCase()} ୨୧`)
        .setDescription(
            characters.length === 0
                ? '🌸 Danh mục này hiện chưa có nhân vật. Hãy quay lại sau nhé!'
                : `💗 Danh mục **${category}** hiện có **${characters.length}** nhân vật.\n\n` +
                  `🥢 Mời nàng chọn một anh trong danh sách bên dưới!\n\n` +
                  `📖 Trang ${page + 1}/${totalPages}`
        )
        .setFooter({
            text: 'TYN Character Menu'
        });
}

// =====================================
// MENU CHỌN NHÂN VẬT + PHÂN TRANG
// =====================================

function createCharacterComponents(category, characters, page) {
    const totalPages = Math.ceil(characters.length / PAGE_SIZE);

    const start = page * PAGE_SIZE;
    const pageCharacters = characters.slice(
        start,
        start + PAGE_SIZE
    );

    const rows = [];

    if (pageCharacters.length > 0) {
        const characterMenu = new StringSelectMenuBuilder()
            .setCustomId(
                `tyn_character|${encodeURIComponent(category)}|${page}`
            )
            .setPlaceholder('💗 Mời nàng chọn nhân vật')
            .setMinValues(1)
            .setMaxValues(1)
            .addOptions(
                pageCharacters.map(character => ({
                    label: character.name.slice(0, 100),
                    value: character.id,
                    description: (
                        character.description || 'Nhân vật TYN'
                    ).slice(0, 100),
                    emoji: '💗'
                }))
            );

        rows.push(
            new ActionRowBuilder().addComponents(characterMenu)
        );
    }

    const buttons = new ActionRowBuilder();

    buttons.addComponents(
        new ButtonBuilder()
            .setCustomId('tyn_back_category')
            .setLabel('Danh mục')
            .setEmoji('🌸')
            .setStyle(ButtonStyle.Secondary)
    );

    if (totalPages > 1) {
        buttons.addComponents(
            new ButtonBuilder()
                .setCustomId(
                    `tyn_prev|${encodeURIComponent(category)}|${page}`
                )
                .setLabel('Trang trước')
                .setEmoji('◀️')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(page === 0),

            new ButtonBuilder()
                .setCustomId(
                    `tyn_next|${encodeURIComponent(category)}|${page}`
                )
                .setLabel('Trang sau')
                .setEmoji('▶️')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(page >= totalPages - 1)
        );
    }

    rows.push(buttons);

    return rows;
}

// =====================================
// EMBED CHI TIẾT NHÂN VẬT
// =====================================

function createCharacterEmbed(character) {
    return new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(`💗 ${character.name}`)
        .setDescription(
            `୨୧ DANH MỤC: **${character.category}**\n\n` +
            `${character.description || 'Chưa có mô tả nhân vật.'}`
        )
        .setFooter({
            text: 'TYN Character Database'
        });
}

// =====================================
// BOT ONLINE
// =====================================

function isAdmin(interaction) {
    return interaction.memberPermissions?.has('Administrator') ?? false;
}

client.once(Events.ClientReady, readyClient => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💗 BOT TYN ĐÃ ONLINE');
    console.log(`Tên bot: ${readyClient.user.tag}`);
    console.log(`Bot ID: ${readyClient.user.id}`);
    console.log(`Số nhân vật: ${readCharacters().length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━');
});

// =====================================
// TẤT CẢ INTERACTIONS
// =====================================

client.on(Events.InteractionCreate, async interaction => {
    try {

        // ---------------------------------
        // SLASH COMMAND
        // ---------------------------------

        if (interaction.isChatInputCommand()) {
            const command = interaction.commandName;

            // PING
            if (command === 'ping') {
                await interaction.reply({
                    content: '💗 Bot TYN đang hoạt động bình thường!',
                    ephemeral: true
                });
                return;
            }

            // KIỂM TRA QUYỀN ADMIN
            const adminCommands = [
                'setup-panel',
                'themnhanvat',
                'suanhanvat',
                'xoanhanvat'
            ];

            if (
                adminCommands.includes(command) &&
                !isAdmin(interaction)
            ) {
                await interaction.reply({
                    content: '🔒 Bạn không có quyền quản trị TYN!',
                    ephemeral: true
                });
                return;
            }

            // SETUP PANEL
            if (command === 'setup-panel') {
                await interaction.reply({
                    content: '💗 Bảng thực đơn TYN đã được tạo!',
                    embeds: [createMainEmbed()],
                    components: [createCategoryMenu()]
                });
                return;
            }

            // THÊM NHÂN VẬT
            if (command === 'themnhanvat') {
                const name = interaction.options.getString('ten');
                const category = interaction.options.getString('danh_muc');
                const link = interaction.options.getString('link');
                const description =
                    interaction.options.getString('mo_ta') ||
                    'Chưa có mô tả.';

                const characters = readCharacters();

                if (characters.some(c =>
                    c.name.toLowerCase() === name.toLowerCase()
                )) {
                    await interaction.reply({
                        content: '⚠️ Nhân vật này đã tồn tại!',
                        ephemeral: true
                    });
                    return;
                }

                characters.push({
                    id: Date.now().toString(),
                    name,
                    category,
                    link,
                    description,
                    createdAt: new Date().toISOString(),
                    createdBy: interaction.user.id
                });

                saveCharacters(characters);

                await interaction.reply({
                    content: `💗 Đã thêm **${name}** vào danh sách TYN!`,
                    ephemeral: true
                });
                return;
            }

            // DANH SÁCH NHÂN VẬT
            if (command === 'danhsachnhanvat') {
                const characters = readCharacters();
                const category =
                    interaction.options.getString('danh_muc');

                const filtered = category
                    ? characters.filter(c => c.category === category)
                    : characters;

                if (filtered.length === 0) {
                    await interaction.reply({
                        content: '🌸 Chưa có nhân vật nào trong danh mục này.',
                        ephemeral: true
                    });
                    return;
                }

                const description = filtered
                    .slice(0, 15)
                    .map((c, i) =>
                        `**${i + 1}. ${c.name}**\n` +
                        `Danh mục: ${c.category}\n` +
                        `🔗 [Mở nhân vật](${c.link})`
                    )
                    .join('\n\n');

                const embed = new EmbedBuilder()
                    .setColor(COLOR)
                    .setTitle('୨୧ DANH SÁCH NHÂN VẬT TYN ୨୧')
                    .setDescription(description)
                    .setFooter({
                        text: `Hiển thị ${Math.min(filtered.length, 15)}/${filtered.length} nhân vật`
                    });

                await interaction.reply({
                    embeds: [embed],
                    ephemeral: true
                });
                return;
            }

            // SỬA NHÂN VẬT
            if (command === 'suanhanvat') {
                const name = interaction.options.getString('ten');
                const newName = interaction.options.getString('ten_moi');
                const newCategory =
                    interaction.options.getString('danh_muc');
                const newLink = interaction.options.getString('link');
                const newDescription =
                    interaction.options.getString('mo_ta');

                const characters = readCharacters();

                const character = characters.find(c =>
                    c.name.toLowerCase() === name.toLowerCase()
                );

                if (!character) {
                    await interaction.reply({
                        content: `❌ Không tìm thấy **${name}**.`,
                        ephemeral: true
                    });
                    return;
                }

                if (newName) {
                    const duplicate = characters.some(c =>
                        c.id !== character.id &&
                        c.name.toLowerCase() === newName.toLowerCase()
                    );

                    if (duplicate) {
                        await interaction.reply({
                            content: '⚠️ Tên mới đã tồn tại!',
                            ephemeral: true
                        });
                        return;
                    }

                    character.name = newName;
                }

                if (newCategory) character.category = newCategory;
                if (newLink) character.link = newLink;
                if (newDescription) {
                    character.description = newDescription;
                }

                saveCharacters(characters);

                await interaction.reply({
                    content: `💗 Đã cập nhật nhân vật **${character.name}**!`,
                    ephemeral: true
                });
                return;
            }
// =====================================
// XÓA NHÂN VẬT - TẠO XÁC NHẬN
// =====================================
if (command === 'xoanhanvat') {
    const name = interaction.options.getString('ten')?.trim();

    const characters = readCharacters();

    const character = characters.find(c =>
        String(c.name || '').trim().toLowerCase() ===
        name.toLowerCase()
    );

    if (!character) {
        await interaction.reply({
            content: `❌ Không tìm thấy nhân vật **${name}**.`,
            ephemeral: true
        });
        return;
    }

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`confirm_delete_${character.id}`)
            .setLabel('Xác nhận xóa')
            .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
            .setCustomId(`cancel_delete_${character.id}`)
            .setLabel('Hủy')
            .setStyle(ButtonStyle.Secondary)
    );

    await interaction.reply({
        content:
            `⚠️ Bạn có chắc chắn muốn xóa **${character.name}** không?\n` +
            `ID: \`${character.id}\`\n` +
            `Thao tác này chỉ xóa nhân vật được chọn.`,
        components: [row],
        ephemeral: true
    });

    return;
}

        // ---------------------------------
        // CHỌN DANH MỤC
        // ---------------------------------

        
// ---------------------------------
// CHỌN DANH MỤC - MENU RIÊNG TƯ
// ---------------------------------

if (
    interaction.isStringSelectMenu() &&
    interaction.customId === 'tyn_category'
) {
    const category = interaction.values[0];

    const characters = readCharacters().filter(
        c => c.category === category
    );

    const embed = createCategoryEmbed(
        category,
        characters,
        0
    );

    const components = createCharacterComponents(
        category,
        characters,
        0
    );

    await interaction.reply({
        embeds: [embed],
        components,
        ephemeral: true
    });

    return;
}

        // ---------------------------------
        // CHỌN NHÂN VẬT
        // ---------------------------------

        if (
            interaction.isStringSelectMenu() &&
            interaction.customId.startsWith('tyn_character|')
        ) {
            const characterId = interaction.values[0];
            const character = readCharacters().find(
                c => c.id === characterId
            );

            if (!character) {
                await interaction.reply({
                    content: '❌ Nhân vật không còn tồn tại!',
                    ephemeral: true
                });
                return;
            }

            const embed = createCharacterEmbed(character);

            const rows = [];

            try {
                const url = new URL(character.link);

                if (
                    url.protocol === 'https:' ||
                    url.protocol === 'http:'
                ) {
                    rows.push(
                        new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setLabel('MỞ PHIẾU MUKBANG ĂM CHÃ HƠM')
                                .setStyle(ButtonStyle.Link)
                                .setURL(character.link)
                                .setEmoji('💗')
                        )
                    );
                }
            } catch {
                // Link không hợp lệ thì chỉ hiện embed
            }
            await interaction.reply({
                content:
                    `╭─────── ⋆⋅☆⋅⋆ ───────╮\n` +
                    `୨୧ **ĂM CHÃ ĐANG ĐỢI BÀ CHÃ** ୨୧\n` +
                    `╰─────── ⋆⋅☆⋅⋆ ───────╯\n\n` +

                    `Gió đưa cành trúc la đà,\n` +
                    `Mời nàng ghé lại nhà ta một phen.\n` +
                    `Mỹ nam đã đứng chờ bên,\n` +
                    `Chỉ mong nàng đến gọi tên một người.\n\n` +

                    `Phiếu đăng ký đã sẵn rồi,\n` +
                    `Nàng mau điền nhé, đừng ngồi ngắm suông.\n` +
                    `Kẻo mai duyên lỡ giữa đường,\n` +
                    `Chồng người ta rước, nàng buồn ai nghe?\n\n` +

                    `✧ **MỜI NÀNG CHỐT ĐƠN ĐỊNH MỆNH**\n` +
                    `↳ *Một cú nhấp, một lần nhập cuộc!*\n\n` +

                    `━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `♡ Chúc nàng nhập vai vui vẻ, gặp đúng chân ái, né xa những cú plot twist không báo trước!`,

                components: rows,
                ephemeral: true
            });

            return;
                return;
            }

            // =====================================
// XÁC NHẬN XÓA NHÂN VẬT
// =====================================
if (id.startsWith('confirm_delete_')) {
    if (!isAdmin(interaction)) {
        await interaction.reply({
            content: '🔒 Bạn không có quyền!',
            ephemeral: true
        });
        return;
    }

    const characterId = id.slice('confirm_delete_'.length);

    const characters = readCharacters();

    const index = characters.findIndex(
        c => String(c.id) === String(characterId)
    );

    if (index === -1) {
        await interaction.update({
            content: '❌ Không tìm thấy nhân vật cần xóa. Dữ liệu chưa bị thay đổi.',
            components: []
        });
        return;
    }

    // Chỉ xóa đúng nhân vật có ID được xác nhận
    const deleted = characters[index];
    const updatedCharacters = characters.filter(
        c => String(c.id) !== String(characterId)
    );

    try {
        saveCharacters(updatedCharacters);

        await interaction.update({
            content: `🗑️ Đã xóa **${deleted.name}** khỏi dữ liệu TYN!`,
            components: []
        });

        console.log(`Đã xóa nhân vật: ${deleted.name} | ID: ${characterId}`);
    } catch (error) {
        console.error('Lỗi khi xóa nhân vật:', error);

        await interaction.update({
            content: '❌ Không thể lưu dữ liệu sau khi xóa. Vui lòng kiểm tra Logs.',
            components: []
        });
    }

    return;
}

            // QUAY LẠI DANH MỤC
            if (id === 'tyn_back_category') {
                await interaction.update({
                    embeds: [createMainEmbed()],
                    components: [createCategoryMenu()]
                });
                return;
            }

            // PHÂN TRANG
            if (
                id.startsWith('tyn_prev|') ||
                id.startsWith('tyn_next|')
            ) {
                const [action, encodedCategory, currentPage] =
                    id.split('|');

                const category = decodeURIComponent(encodedCategory);
                const page = Number(currentPage);

                const characters = readCharacters().filter(
                    c => c.category === category
                );

                const totalPages = Math.max(
                    1,
                    Math.ceil(characters.length / PAGE_SIZE)
                );

                const newPage = action === 'tyn_next'
                    ? Math.min(page + 1, totalPages - 1)
                    : Math.max(page - 1, 0);

                await interaction.update({
                    embeds: [
                        createCategoryEmbed(
                            category,
                            characters,
                            newPage
                        )
                    ],
                    components: createCharacterComponents(
                        category,
                        characters,
                        newPage
                    )
                });

                return;
            }
        }

    } catch (error) {
        console.error('❌ Interaction Error:', error);

        const errorReply = {
            content: '❌ Có lỗi xảy ra khi xử lý thao tác!',
            flags: MessageFlags.Ephemeral
        };

        if (interaction.isRepliable()) {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorReply).catch(console.error);
            } else {
                await interaction.reply(errorReply).catch(console.error);
            }
        }
    }
});

// =====================================
// ERROR HANDLING
// =====================================

client.on(Events.Error, error => {
    console.error('❌ Discord Client Error:', error);
});

process.on('unhandledRejection', error => {
    console.error('❌ Unhandled Rejection:', error);
});

// =====================================
// LOGIN
// =====================================

if (!process.env.DISCORD_TOKEN) {
    console.error('❌ Không tìm thấy DISCORD_TOKEN trong .env');
    process.exit(1);
}

client.login(process.env.DISCORD_TOKEN)
    .catch(error => {
        console.error('❌ Không thể đăng nhập bot:', error);
    });
