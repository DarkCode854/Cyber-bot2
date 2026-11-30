import { Telegraf, Markup, session } from 'telegraf';
import dotenv from 'dotenv';
dotenv.config();

const bot = new Telegraf(process.env.BOT_TOKEN);
const ADMIN = process.env.ADMIN_CHAT_ID;
bot.use(session());

const tariffs = {
  weekday: {
    STANDART: { hour: 200, h3: 490, h5: 790, night: 400 },
    COMFORT: { hour: 250, h3: 630, h5: 800, night: 650 },
    VIP: { hour: 450, h3: 1200, h5: 1500, night: 1000 }
  },
  weekend: {
    STANDART: { hour: 280, h3: 650, h5: 1000, night: 560 },
    COMFORT: { hour: 300, h3: 750, h5: 1100, night: 780 },
    VIP: { hour: 550, h3: 1500, h5: 2000, night: 1200 }
  }
};

const pcs = [
  { n: 1, gpu: 'RTX 4060', free: true },
  { n: 2, gpu: 'RTX 4060', free: true },
  { n: 3, gpu: 'RTX 4060 Ti', free: false },
  { n: 4, gpu: 'RTX 4060', free: true },
  { n: 5, gpu: 'RTX 4070', free: true },
  { n: 6, gpu: 'RTX 4060 Ti', free: false },
  { n: 7, gpu: 'RTX 4060', free: true },
  { n: 8, gpu: 'RTX 4070', free: false },
  { n: 9, gpu: 'RTX 4060', free: true },
  { n: 10, gpu: 'RTX 4060 Ti', free: true },
  { n: 11, gpu: 'RTX 4070', free: true },
  { n: 12, gpu: 'RTX 4060', free: false },
  { n: 13, gpu: 'RTX 4060 Ti', free: true },
  { n: 14, gpu: 'RTX 4060', free: true },
  { n: 15, gpu: 'RTX 4070', free: false },
  { n: 16, gpu: 'RTX 4060', free: true },
  { n: 17, gpu: 'RTX 4060 Ti', free: true },
  { n: 18, gpu: 'RTX 4070', free: true },
  { n: 19, gpu: 'RTX 4060', free: false },
  { n: 20, gpu: 'RTX 4060 Ti', free: true }
];

const mainMenu = () =>
  Markup.keyboard([
    ['🖥 Тарифы', '🟢 Свободные ПК'],
    ['📅 Забронировать', '🎁 Сертификат'],
    ['📍 Адрес', '❓ FAQ'],
    ['🌐 Сайт']
  ]).resize();

const cancelKb = () => Markup.keyboard([['❌ Отмена']]).resize();

bot.start(async (ctx) => {
  ctx.session = {};
  await ctx.reply('⚡ CYBER ARENA\n\nВыбери действие 👇', mainMenu());
});

bot.hears('🖥 Тарифы', async (ctx) => {
  await ctx.reply(
    'Какой день?',
    Markup.inlineKeyboard([
      [Markup.button.callback('Будни', 'tariff_weekday')],
      [Markup.button.callback('Выходные', 'tariff_weekend')]
    ])
  );
});

bot.action(/tariff_(weekday|weekend)/, async (ctx) => {
  const day = ctx.match[1];
  const t = tariffs[day];
  const title = day === 'weekday' ? 'БУДНИ' : 'ВЫХОДНЫЕ';
  await ctx.answerCbQuery();
  await ctx.reply(
    `💰 Тарифы — ${title}\n\nSTANDART: 1ч ${t.STANDART.hour}₽ · 3ч ${t.STANDART.h3}₽ · 5ч ${t.STANDART.h5}₽ · Ночь ${t.STANDART.night}₽\nCOMFORT: 1ч ${t.COMFORT.hour}₽ · 3ч ${t.COMFORT.h3}₽ · 5ч ${t.COMFORT.h5}₽ · Ночь ${t.COMFORT.night}₽\nVIP: 1ч ${t.VIP.hour}₽ · 3ч ${t.VIP.h3}₽ · 5ч ${t.VIP.h5}₽ · Ночь ${t.VIP.night}₽`,
    mainMenu()
  );
});

bot.hears('🟢 Свободные ПК', async (ctx) => {
  const free = pcs.filter((p) => p.free);
  await ctx.reply(
    `🟢 Свободно: ${free.length}/20\n\n` + free.map((p) => `✅ ПК ${p.n} · ${p.gpu}`).join('\n'),
    mainMenu()
  );
});

bot.hears('📅 Забронировать', async (ctx) => {
  ctx.session = { step: 'zone' };
  await ctx.reply(
    'Выбери зону:',
    Markup.keyboard([['STANDART', 'COMFORT'], ['VIP', 'PS5'], ['❌ Отмена']]).resize()
  );
});

bot.hears(['STANDART', 'COMFORT', 'VIP', 'PS5'], async (ctx) => {
  if (ctx.session?.step !== 'zone') return;
  ctx.session.zone = ctx.message.text;
  ctx.session.step = 'date';
  await ctx.reply('Напиши дату (например 05.12):', cancelKb());
});

bot.hears('❌ Отмена', async (ctx) => {
  ctx.session = {};
  await ctx.reply('Отменено.', mainMenu());
});

bot.on('text', async (ctx, next) => {
  const step = ctx.session?.step;
  if (!step) return next();
  const text = ctx.message.text.trim();
  if (text === '❌ Отмена') return next();

  if (step === 'date') {
    ctx.session.date = text;
    ctx.session.step = 'time';
    return ctx.reply('Напиши время (18:00):', cancelKb());
  }
  if (step === 'time') {
    ctx.session.time = text;
    ctx.session.step = 'name';
    return ctx.reply('Как тебя зовут?', cancelKb());
  }
  if (step === 'name') {
    ctx.session.name = text;
    ctx.session.step = 'phone';
    return ctx.reply('Номер телефона:', cancelKb());
  }
  if (step === 'phone') {
    ctx.session.phone = text;
    const s = ctx.session;
    ctx.session.step = 'confirm';
    return ctx.reply(
      `Проверь:\n${s.name}\n${s.phone}\n${s.zone}\n${s.date}\n${s.time}`,
      Markup.keyboard([['✅ Подтвердить', '❌ Отмена']]).resize()
    );
  }
  if (step === 'confirm' && text === '✅ Подтвердить') {
    const s = ctx.session;
    try {
      await bot.telegram.sendMessage(
        ADMIN,
        `Бронь:\n${s.name}\n${s.phone}\n${s.zone}\n${s.date}\n${s.time}\nid:${ctx.from.id}`
      );
    } catch (e) {}
    ctx.session = {};
    return ctx.reply('Заявка отправлена! Админ напишет.', mainMenu());
  }
  return next();
});

bot.hears('🎁 Сертификат', async (ctx) =>
  ctx.reply('Сертификаты 500/1000/2000/5000 ₽. Напиши сумму и кому/от кого.', mainMenu())
);
bot.hears('📍 Адрес', async (ctx) =>
  ctx.reply('Красногорск, Строительная 3А, 3 этаж. 24/7. +7 999 123-45-67', mainMenu())
);
bot.hears('❓ FAQ', async (ctx) =>
  ctx.reply('Без брони можно, но лучше бронировать. Скидки до 15%. С 14 лет сами.', mainMenu())
);
bot.hears('🌐 Сайт', async (ctx) =>
  ctx.reply('Сайт клуба — пока бронируй через бота.', mainMenu())
);

bot.launch().then(() => console.log('Бот запущен'));
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
