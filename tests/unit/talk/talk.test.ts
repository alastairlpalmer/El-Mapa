import { describe, expect, it } from 'vitest';
import type { TalkReply } from '@/content';
import {
  fromPack,
  matchReply,
  meet,
  personalChat,
  saveAfter,
  startTalk,
  talkReducer,
  type Chat,
  type Talk,
} from '@/talk/talk';

const say = (es: string, to?: string): TalkReply => ({ es, en: `en:${es}`, ...(to ? { to } : {}) });
const chat = (id: string, who = 'ana'): Chat => ({
  id,
  region: 1,
  who,
  after: 'z1.q1-plaza',
  turns: [
    {
      id: 'start',
      says: { es: '¿Qué tal?', en: 'How are you?' },
      replies: [
        say('Bien.', 'good'),
        say('Mal.', 'bad'),
        { es: 'Soy yo.', en: 'It is me.', odd: true },
      ],
    },
    { id: 'good', says: { es: '¡Bien!', en: 'Good!' }, replies: [say('Adiós.'), say('Hola.')] },
    { id: 'bad', says: { es: '¿Mal?', en: 'Bad?' }, replies: [say('Sí.'), say('No.')] },
  ],
});
const reply = (talk: Talk, es: string): Talk =>
  talkReducer(talk, { type: 'reply', reply: talk.turn.replies.find((r) => r.es === es)! });

describe('a talk', () => {
  it('goes the way that the reply decides, to the end', () => {
    const start = startTalk(chat('a'), false);
    expect(reply(start, 'Bien.').turn.id).toBe('good');
    const bad = reply(start, 'Mal.');
    expect(bad.turn.id).toBe('bad');
    const end = reply(bad, 'Sí.');
    expect(end).toMatchObject({ ended: true, turns: 2, clean: 2 });
    expect(end.log.map((l) => l.es)).toEqual(['¿Qué tal?', 'Mal.', '¿Mal?', 'Sí.']);
  });

  it('stays in the turn after a reply that does not fit, and that turn is not clean', () => {
    const odd = reply(startTalk(chat('a'), false), 'Soy yo.');
    expect(odd).toMatchObject({ turns: 0, tried: ['Soy yo.'] });
    expect(odd.turn.id).toBe('start');
    expect(reply(odd, 'Bien.')).toMatchObject({ turns: 1, clean: 0, tried: [] });
  });

  it('from memory, shows only the replies that fit; the Spanish counts as help', () => {
    const talk = startTalk(chat('a'), true);
    expect(talk.replies.map((r) => r.es).sort()).toEqual(['Bien.', 'Mal.']);
    expect(reply(talkReducer(talk, { type: 'show' }), 'Bien.').clean).toBe(0);
    expect(reply(talkReducer(talk, { type: 'missed' }), 'Bien.').clean).toBe(0);
  });
});

describe('fromPack', () => {
  it('makes a talk of the turns of a word pack', () => {
    const pack = fromPack({
      id: 'z2.v1-x',
      zone: 2,
      speaker: 'iker',
      chat: ['Uno', 'Dos'].map((es) => ({ es, en: es, reply: say(`${es}.`), wrong: [say('No')] })),
    });
    expect(pack).toMatchObject({ region: 2, who: 'iker', after: 'z2.v1-x' });
    const end = reply(reply(startTalk(pack, false), 'Uno.'), 'Dos.');
    expect(end.ended).toBe(true);
  });
});

describe('personalChat', () => {
  it('puts the name and the form of address in the lines and the replies', () => {
    const base = chat('a');
    const turns = [
      {
        id: 'start',
        says: { es: 'Hola, {playerName}.', en: 'Hello, {playerName}.' },
        replies: [say('Estoy {g:cansado|cansada}.'), say('No.')],
      },
    ];
    const mine = personalChat({ ...base, turns }, { playerName: 'Alex', addressForm: 'f' });
    expect(mine.turns[0]!.says).toEqual({ es: 'Hola, Alex.', en: 'Hello, Alex.' });
    expect(mine.turns[0]!.replies[0]!.es).toBe('Estoy cansada.');
  });
});

describe('matchReply', () => {
  const tall = [say('Mi hermano es alto.'), say('Mi hermana es alta.')];

  it('takes the exact reply before a close one', () => {
    expect(matchReply(['mi hermana es alta'], tall, 'speech', 1)).toEqual({ reply: tall[1] });
    expect(matchReply(['mi hermana es alta'], tall, 'typed', 1)).toEqual({ reply: tall[1] });
  });

  it('forgives accents by voice, and in the first zone', () => {
    const replies = [say('Está en la panadería.'), say('No.')];
    expect(matchReply(['esta en la panaderia'], replies, 'typed', 1)).toHaveProperty('reply');
    expect(matchReply(['esta en la panaderia'], replies, 'typed', 2)).toHaveProperty('almost');
    expect(matchReply(['esta en la panaderia'], replies, 'speech', 2)).toHaveProperty('reply');
  });

  it('takes the other ways to say it, and says when nothing is close', () => {
    const replies = [{ ...say('Mi padre es alto.'), also: ['Es alto.'] }];
    expect(matchReply(['es alto'], replies, 'typed', 1)).toEqual({ reply: replies[0] });
    expect(matchReply(['quiero pan'], replies, 'typed', 1)).toEqual({ almost: false });
  });
});

describe('meet', () => {
  const chats = [chat('a1', 'ana'), chat('a2', 'ana'), chat('b1', 'ben')];

  it('is a random person, but not the last one', () => {
    expect(meet(chats, { done: [] }, null, () => 0)?.id).toBe('a1');
    expect(meet(chats, { done: [] }, null, () => 0.99)?.id).toBe('b1');
    expect(meet(chats, { done: [] }, 'ana', () => 0)?.id).toBe('b1');
  });

  it('starts new talks first, then the one from longest ago', () => {
    expect(meet(chats, { done: ['a1', 'b1'] }, 'ben', () => 0)?.id).toBe('a2');
    expect(meet(chats, { done: ['b1', 'a2', 'a1'] }, 'ben', () => 0)?.id).toBe('a2');
  });

  it('works with one person, and with nobody', () => {
    expect(meet([chat('a1')], { done: ['a1'] }, 'ana')?.id).toBe('a1');
    expect(meet([], { done: [] }, null)).toBeNull();
  });
});

describe('saveAfter', () => {
  it('counts the talk and puts it last', () => {
    expect(saveAfter({ talks: 2, done: ['a', 'b'] }, 'a')).toEqual({ talks: 3, done: ['b', 'a'] });
  });
});
