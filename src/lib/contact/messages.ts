export type ContactLang = 'es' | 'en';

export const FALLBACK_EMAIL = 'matuserafini@gmail.com';

export const messages = {
  es: {
    name: 'Escribí tu nombre.',
    email: 'Escribí tu email.',
    emailBad: 'Ese email no parece válido. Revisá que tenga la forma nombre@dominio.com.',
    message: 'Escribí tu mensaje.',
    summary: 'Hay campos para corregir. Revisá los mensajes en rojo.',
    sending: 'Enviando…',
    ok: 'Mensaje enviado. Gracias, te respondo pronto.',
    rateLimited: 'Enviaste varios mensajes seguidos. Probá de nuevo en unos minutos.',
    unavailable: `No pude enviar el mensaje. Escribime directo a ${FALLBACK_EMAIL}.`,
  },
  en: {
    name: 'Enter your name.',
    email: 'Enter your email.',
    emailBad: 'That email does not look valid. Check it has the form name@domain.com.',
    message: 'Enter your message.',
    summary: 'Some fields need fixing. Check the messages in red.',
    sending: 'Sending…',
    ok: 'Message sent. Thanks, I will get back to you soon.',
    rateLimited: 'You sent several messages in a row. Try again in a few minutes.',
    unavailable: `I could not send the message. Write to me directly at ${FALLBACK_EMAIL}.`,
  },
} as const;

export type MessageKey = keyof (typeof messages)['es'];
