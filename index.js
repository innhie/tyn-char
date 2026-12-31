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
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags,
    REST,
    Routes
} = require('discord.js');

const fs = require('node:fs');
const path = require('node:path');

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

const MENU_IMAGE_URL =
    'https://cdn.phototourl.com/anon/2026-12-30-417e5c64-2eb9-4b0a-bfc4-93ec6dec782c.gif';

const COLOR = 0xFF7FA7;
const PAGE_SIZE = 25;

const DATA_DIR = process.env.DATA_DIR || '/tmp/tyn-data';
const DATA_FILE = path.join(DATA_DIR, 'characters.json');
const SOURCE_FILE = path.join(__dirname, 'data', 'characters.json');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// =====================================
// DATABASE
// =====================================

function ensureDatabase() {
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
}

function readCharacters() {
    ensureDatabase();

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
    ensureDatabase();

    const temporaryFile = `${DATA_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify({ characters }, null, 2),
        'utf8'
    );

    fs.renameSync(temporaryFile, DATA_FILE);
}

function makeCharacterId() {
    return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function isAdmin(interaction) {
    return Boolean(
        interaction.memberPermissions?.has(
            PermissionFlagsBits.Administrator
        )
    );
}

function isValidHttpUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
        return false;
    }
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

    if (isValidHttpUrl(MENU_IMAGE_URL)) {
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
                description: `Khám phá nhân vật ${category}`.slice(0, 100),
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
                  '🥢 Mời nàng chọn một anh trong danh sách bên dưới!\n\n' +
                  `📖 Trang ${page + 1}/${totalPages}`
        )
        .setFooter({
            text: 'TYN Character Menu'
        });
}

// =====================================
// MENU NHÂN VẬT + PHÂN TRANG
// =====================================

function createCharacterComponents(category, characters, page) {
    const totalPages = Math.max(
        1,
        Math.ceil(characters.length / PAGE_SIZE)
    );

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
                    label: String(character.name || 'Nhân vật').slice(0, 100),
                    value: String(character.id).slice(0, 100),
                    description: String(
                        character.description || 'Nhân vật TYN'
                    ).slice(0, 100),
                    emoji: '💗'
                }))
            );

        rows.push(
            new ActionRowBuilder().addComponents(characterMenu)
        );
    }

    const buttons = new ActionRowBuilder().addComponents(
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
                .setDisabled(page <= 0),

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
    const description =
        '╭─────── ⋆⋅☆⋅⋆ ───────╮\n' +
        '୨୧ **ĂM CHÃ ĐANG ĐỢI BÀ CHÃ** ୨୧\n' +
        '╰─────── ⋆⋅☆⋅⋆ ───────╯\n\n' +
        'Gió đưa cành trúc la đà,\n' +
        'Mời người lữ khách ghé qua cửa này.\n' +
        'Kịch hay chưa mở màn ngay,\n' +
        'Thì xin hãy tạm dừng tay chút nào.\n\n' +
        'Điền sơ cái phiếu làm giàu,\n' +
        'Chọn ngay nhân vật đẹp màu mộng mơ.\n' +
        'Kẻo vào đứng ngẩn đứng ngơ,\n' +
        'Chẳng biết mình là phản diện hay thơ của người!\n\n' +
        '✧ **MỜI CỤC DÀNG CHỐT ĐƠN ĂM CHÃ NÀY**\n' +
        '↳ Nhấn nút bên dưới để mở phiếu đăng ký.\n\n' +
        '━━━━━━━━━━━━━━━━━━━━\n\n' +
        '♡ Chúc bạn một chuyến phiêu lưu không bị "quay xe" và có thật nhiều kỷ niệm đáng nhớ!';

    return new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(`💗 ${character.name}`)
        .setDescription(
            `୨୧ DANH MỤC: **${character.category || 'Khác'}**\n\n` +
            `${character.description || 'Chưa có mô tả nhân vật.'}\n\n` +
            description
        )
        .setFooter({
            text: 'TYN Character Database'
        });
}
// =====================================
// ĐĂNG KÝ SLASH COMMAND
// =====================================

const commands = [
    new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Kiểm tra trạng thái bot TYN'),

    new SlashCommandBuilder()
        .setName('setup-panel')
        .setDescription('Tạo bảng thực đơn nhân vật TYN'),

    new SlashCommandBuilder()
        .setName('themnhanvat')
        .setDescription('Thêm nhân vật vào database TYN')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Danh mục nhân vật')
                .setRequired(true)
                .addChoices(
                    ...CATEGORIES.map(c => ({
                        name: c,
                        value: c
                    }))
                )
        )
        .addStringOption(option =>
            option.setName('link')
                .setDescription('Link phiếu đăng ký nhân vật')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('mo_ta')
                .setDescription('Mô tả nhân vật')
                .setRequired(false)
        ),

    new SlashCommandBuilder()
        .setName('danhsachnhanvat')
        .setDescription('Xem danh sách nhân vật TYN')
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Lọc theo danh mục')
                .setRequired(false)
                .addChoices(
                    ...CATEGORIES.map(c => ({
                        name: c,
                        value: c
                    }))
                )
        ),

    new SlashCommandBuilder()
        .setName('suanhanvat')
        .setDescription('Chỉnh sửa thông tin nhân vật')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật hiện tại')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('ten_moi')
                .setDescription('Tên mới')
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Danh mục mới')
                .setRequired(false)
                .addChoices(
                    ...CATEGORIES.map(c => ({
                        name: c,
                        value: c
                    }))
                )
        )
        .addStringOption(option =>
            option.setName('link')
                .setDescription('Link mới')
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName('mo_ta')
                .setDescription('Mô tả mới')
                .setRequired(false)
        ),

    new SlashCommandBuilder()
        .setName('xoanhanvat')
        .setDescription('Xóa nhân vật khỏi database')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật cần xóa')
                .setRequired(true)
        )
].map(command => command.toJSON());

// =====================================
// ĐĂNG KÝ COMMAND KHI BOT ONLINE
// =====================================

client.once(Events.ClientReady, async readyClient => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('💗 BOT TYN ĐÃ ONLINE');
    console.log(`Tên bot: ${readyClient.user.tag}`);
    console.log(`Bot ID: ${readyClient.user.id}`);
    console.log(`Số nhân vật: ${readCharacters().length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━');

    const rest = new REST({ version: '10' })
        .setToken(process.env.DISCORD_TOKEN);

    try {
        const clientId = process.env.DISCORD_CLIENT_ID;
        const guildId = process.env.GUILD_ID;

        if (!clientId) {
            console.error('❌ Thiếu DISCORD_CLIENT_ID');
            return;
        }

        if (guildId) {
            await rest.put(
                Routes.applicationGuildCommands(clientId, guildId),
                { body: commands }
            );

            console.log('💗 Đã cập nhật Slash Commands cho server!');
        } else {
            await rest.put(
                Routes.applicationCommands(clientId),
                { body: commands }
            );

            console.log('💗 Đã cập nhật Global Slash Commands!');
        }
    } catch (error) {
        console.error('❌ Lỗi đăng ký Slash Commands:', error);
    }
});

// =====================================
// INTERACTION HANDLER
// =====================================

client.on(Events.InteractionCreate, async interaction => {
    try {

        // =================================
        // SLASH COMMANDS
        // =================================

        if (interaction.isChatInputCommand()) {
            const command = interaction.commandName;

            if (command === 'ping') {
                await interaction.reply({
                    content: '💗 Bot TYN đang hoạt động bình thường!',
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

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
                    flags: MessageFlags.Ephemeral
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
                const name = interaction.options
                    .getString('ten')
                    .trim();

                const category = interaction.options
                    .getString('danh_muc');

                const link = interaction.options
                    .getString('link')
                    .trim();

                const description =
                    interaction.options.getString('mo_ta') ||
                    'Chưa có mô tả.';

                if (!isValidHttpUrl(link)) {
                    await interaction.reply({
                        content: '❌ Link không hợp lệ!',
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                const characters = readCharacters();

                if (characters.some(c =>
                    String(c.name).toLowerCase() === name.toLowerCase()
                )) {
                    await interaction.reply({
                        content: '⚠️ Nhân vật này đã tồn tại!',
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                characters.push({
                    id: makeCharacterId(),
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
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            // DANH SÁCH NHÂN VẬT

            if (command === 'danhsachnhanvat') {
                const characters = readCharacters();

                const category = interaction.options
                    .getString('danh_muc');

                const filtered = category
                    ? characters.filter(c => c.category === category)
                    : characters;

                if (filtered.length === 0) {
                    await interaction.reply({
                        content: '🌸 Chưa có nhân vật nào trong danh mục này.',
                        flags: MessageFlags.Ephemeral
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
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            // SỬA NHÂN VẬT

            if (command === 'suanhanvat') {
                const name = interaction.options
                    .getString('ten')
                    .trim();

                const newName = interaction.options
                    .getString('ten_moi');

                const newCategory = interaction.options
                    .getString('danh_muc');

                const newLink = interaction.options
                    .getString('link');

                const newDescription = interaction.options
                    .getString('mo_ta');

                const characters = readCharacters();

                const character = characters.find(c =>
                    String(c.name).toLowerCase() === name.toLowerCase()
                );

                if (!character) {
                    await interaction.reply({
                        content: `❌ Không tìm thấy **${name}**.`,
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                if (newName) {
                    const duplicate = characters.some(c =>
                        c.id !== character.id &&
                        String(c.name).toLowerCase() === newName.toLowerCase()
                    );

                    if (duplicate) {
                        await interaction.reply({
                            content: '⚠️ Tên mới đã tồn tại!',
                            flags: MessageFlags.Ephemeral
                        });
                        return;
                    }

                    character.name = newName.trim();
                }

                if (newCategory) {
                    character.category = newCategory;
                }

                if (newLink) {
                    if (!isValidHttpUrl(newLink)) {
                        await interaction.reply({
                            content: '❌ Link mới không hợp lệ!',
                            flags: MessageFlags.Ephemeral
                        });
                        return;
                    }

                    character.link = newLink;
                }

                if (newDescription !== null) {
                    character.description = newDescription;
                }

                saveCharacters(characters);

                await interaction.reply({
                    content: `💗 Đã cập nhật nhân vật **${character.name}**!`,
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            // XÓA NHÂN VẬT

            if (command === 'xoanhanvat') {
                const name = interaction.options
                    .getString('ten')
                    .trim();

                const characters = readCharacters();

                const character = characters.find(c =>
                    String(c.name).trim().toLowerCase() === name.toLowerCase()
                );

                if (!character) {
                    await interaction.reply({
                        content: `❌ Không tìm thấy **${name}**.`,
                        flags: MessageFlags.Ephemeral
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
                        'Thao tác này chỉ xóa nhân vật được chọn.',
                    components: [row],
                    flags: MessageFlags.Ephemeral
                });

                return;
            }
        }

        // =================================
        // CHỌN DANH MỤC
        // =================================

        if (
            interaction.isStringSelectMenu() &&
            interaction.customId === 'tyn_category'
        ) {
            await interaction.deferReply({
                flags: MessageFlags.Ephemeral
            });

            const category = interaction.values[0];

            const characters = readCharacters().filter(
                c => c.category === category
            );

            await interaction.editReply({
                embeds: [
                    createCategoryEmbed(category, characters, 0)
                ],
                components: createCharacterComponents(
                    category,
                    characters,
                    0
                )
            });

            return;
        }

        // =================================
        // CHỌN NHÂN VẬT
        // =================================

        if (
            interaction.isStringSelectMenu() &&
            interaction.customId.startsWith('tyn_character|')
        ) {
            await interaction.deferUpdate();

            const characterId = interaction.values[0];

            const character = readCharacters().find(
                c => String(c.id) === String(characterId)
            );

            if (!character) {
                await interaction.editReply({
                    content: '❌ Nhân vật không còn tồn tại!',
                    embeds: [],
                    components: []
                });
                return;
            }

            const rows = [];

            if (isValidHttpUrl(character.link)) {
                rows.push(
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setLabel('MỞ PHIẾU ĐĂNG KÝ NHÂN VẬT')
                            .setStyle(ButtonStyle.Link)
                            .setURL(character.link)
                            .setEmoji('💗')
                    )
                );
            }

            await interaction.editReply({
                embeds: [createCharacterEmbed(character)],
                components: rows
            });

            return;
        }

        // =================================
        // BUTTONS
        // =================================

        if (interaction.isButton()) {
            const id = interaction.customId;

            // HỦY XÓA

            if (id.startsWith('cancel_delete_')) {
                if (!isAdmin(interaction)) {
                    await interaction.reply({
                        content: '🔒 Bạn không có quyền!',
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                await interaction.update({
                    content: '💗 Đã hủy thao tác xóa nhân vật.',
                    components: []
                });

                return;
            }

            // XÁC NHẬN XÓA

            if (id.startsWith('confirm_delete_')) {
                if (!isAdmin(interaction)) {
                    await interaction.reply({
                        content: '🔒 Bạn không có quyền!',
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                const characterId = id.slice(
                    'confirm_delete_'.length
                );

                const characters = readCharacters();

                const index = characters.findIndex(
                    c => String(c.id) === String(characterId)
                );

                if (index === -1) {
                    await interaction.update({
                        content: '❌ Không tìm thấy nhân vật cần xóa.',
                        components: []
                    });
                    return;
                }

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

                    console.log(
                        `Đã xóa nhân vật: ${deleted.name} | ID: ${characterId}`
                    );

                } catch (error) {
                    console.error('Lỗi khi xóa:', error);

                    await interaction.update({
                        content: '❌ Không thể lưu dữ liệu sau khi xóa.',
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
                await interaction.deferUpdate();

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

                await interaction.editReply({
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

process.on('uncaughtException', error => {
    console.error('❌ Uncaught Exception:', error);
});

// =====================================
// LOGIN
// =====================================

if (!process.env.DISCORD_TOKEN) {
    console.error('❌ Không tìm thấy DISCORD_TOKEN!');
    process.exit(1);
}

client.login(process.env.DISCORD_TOKEN)
    .catch(error => {
        console.error('❌ Không thể đăng nhập bot:', error);
        process.exit(1);
    });