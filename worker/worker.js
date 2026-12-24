// Бот для Cloudflare Workers. Секреты задаются в настройках Worker, а не в коде:
//   BOT_TOKEN      — токен от @BotFather
//   WEBHOOK_SECRET — любая придуманная строка (латиница и цифры)
//   APP_LINK       — ссылка на мини-приложение, вида https://t.me/имя_бота/flower
//   OWNER_ID       — (необязательно) твой Telegram ID: тогда ботом пользуешься только ты

const json = data => new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Один раз открой в браузере: https://<worker>/setup?key=WEBHOOK_SECRET
    if (url.pathname === '/setup') {
      if (url.searchParams.get('key') !== env.WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/setWebhook`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          url: `${url.origin}/`,
          secret_token: env.WEBHOOK_SECRET,
          allowed_updates: ['inline_query', 'message'],
        }),
      });
      return new Response(await res.text(), { headers: { 'content-type': 'application/json' } });
    }

    if (request.method !== 'POST' ||
        request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) {
      return new Response('ok');
    }

    const update = await request.json();
    const allowed = from => !env.OWNER_ID || String(from.id) === String(env.OWNER_ID);

    // Ты пишешь в чате с ней "@имя_бота " и выбираешь карточку
    if (update.inline_query) {
      const q = update.inline_query;
      return json({
        method: 'answerInlineQuery',
        inline_query_id: q.id,
        cache_time: 0,
        is_personal: true,
        results: !allowed(q.from) ? [] : [{
          type: 'article',
          id: 'flower',
          title: 'Отправить цветок 🌸',
          description: 'Сообщение с кнопкой «открыть»',
          input_message_content: { message_text: 'для тебя 🌸' },
          reply_markup: { inline_keyboard: [[{ text: 'открыть', url: env.APP_LINK }]] },
        }],
      });
    }

    const msg = update.message;
    if (msg && msg.chat.type === 'private' && msg.text && msg.text.startsWith('/start')) {
      return json({
        method: 'sendMessage',
        chat_id: msg.chat.id,
        text: `Открой нужный чат, напиши @имя_этого_бота и пробел, затем выбери карточку.\nТвой ID: ${msg.from.id}`,
      });
    }
    return new Response('ok');
  },
};
