
require('dotenv').config();

const {
    REST,
    Routes,
    SlashCommandBuilder
} = require('discord.js');

const categories = [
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

const commands = [

    new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Kiểm tra hoạt động của bot TYN'),

    new SlashCommandBuilder()
        .setName('setup-panel')
        .setDescription('Tạo bảng thực đơn chọn nhân vật TYN'),

    new SlashCommandBuilder()
        .setName('themnhanvat')
        .setDescription('Thêm nhân vật mới vào dữ liệu TYN')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Danh mục nhân vật')
                .setRequired(true)
                .addChoices(...categories.map(c => ({
                    name: c,
                    value: c
                }))))
        .addStringOption(option =>
            option.setName('link')
                .setDescription('Link nhân vật')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('mo_ta')
                .setDescription('Mô tả nhân vật')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('danhsachnhanvat')
        .setDescription('Xem danh sách nhân vật TYN')
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Lọc theo danh mục')
                .setRequired(false)
                .addChoices(...categories.map(c => ({
                    name: c,
                    value: c
                })))),

    new SlashCommandBuilder()
        .setName('suanhanvat')
        .setDescription('Sửa thông tin nhân vật')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật hiện tại')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('ten_moi')
                .setDescription('Tên mới')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('danh_muc')
                .setDescription('Danh mục mới')
                .setRequired(false)
                .addChoices(...categories.map(c => ({
                    name: c,
                    value: c
                }))))
        .addStringOption(option =>
            option.setName('link')
                .setDescription('Link mới')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('mo_ta')
                .setDescription('Mô tả mới')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('xoanhanvat')
        .setDescription('Xóa nhân vật khỏi dữ liệu TYN')
        .addStringOption(option =>
            option.setName('ten')
                .setDescription('Tên nhân vật cần xóa')
                .setRequired(true))

].map(command => command.toJSON());

const rest = new REST({ version: '10' })
    .setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('💗 Đang đăng ký lệnh TYN...');

        await rest.put(
            Routes.applicationGuildCommands(
                process.env.CLIENT_ID,
                process.env.GUILD_ID
            ),
            { body: commands }
        );

        console.log('✅ Đã đăng ký thành công 6 lệnh!');
    } catch (error) {
        console.error('❌ Lỗi đăng ký:', error);
    }
})();
