/**
 * One conversation with a person of the region. Pure functions: no React, no clock, no saving.
 *
 * The person says a line. The player replies: a tap, the voice, or the keyboard. Every reply
 * that fits goes on, and it decides what the person says next. A reply that does not fit
 * makes the person ask again. Nothing is lost.
 *
 * In a talk that the player knows, the replies are in English only: the Spanish comes from memory.
 */
import type { PackChat, TalkChat, TalkReply, TalkTurn } from '@/content';
import { renderEnglish, renderSpanish, type AddressForm } from '@/content/template';
import type { TalkSave } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';
import { checkAnswer } from '@/services/answerChecker';

export const NO_TALKS: TalkSave = { talks: 0, done: [] };

/** A conversation of `content/talk/`, or the short talk of a word pack. */
export interface Chat {
  id: string;
  /** The region where the person is. */
  region: number;
  who: string;
  /** The quest that opens it. */
  after: string;
  turns: readonly TalkTurn[];
}

/** The first number of an id: "z2.q1-etapa" and "z2-pilar-1" are 2. */
export const zoneOfId = (id: string): number => Number(/^z(\d+)/.exec(id)?.[1] ?? 1);

export const fromFile = (chat: TalkChat): Chat => ({ ...chat, region: zoneOfId(chat.id) });

/** A word pack ends with a short talk. After the pack, its person can start that talk again. */
export function fromPack({ id, zone, speaker, chat }: PackChat): Chat {
  return {
    id,
    region: zone,
    who: speaker,
    after: id,
    turns: chat.map((turn, i) => ({
      id: `t${i}`,
      says: { es: turn.es, en: turn.en },
      replies: [
        { ...turn.reply, ...(i < chat.length - 1 ? { to: `t${i + 1}` } : {}) },
        ...turn.wrong.map((wrong): TalkReply => ({ ...wrong, odd: true })),
      ],
    })),
  };
}

/** Puts the name and the form of address of the player in every line. */
export function personalChat(
  chat: Chat,
  player: { playerName?: string | null; addressForm?: AddressForm | null },
): Chat {
  const playerName = player.playerName ?? '';
  const es = (text: string) =>
    renderSpanish(text, { playerName, addressForm: player.addressForm ?? 'm' });
  const en = (text: string) => renderEnglish(text, { playerName });
  return {
    ...chat,
    turns: chat.turns.map((turn) => ({
      ...turn,
      says: { es: es(turn.says.es), en: en(turn.says.en) },
      replies: turn.replies.map((r) => ({
        ...r,
        es: es(r.es),
        en: en(r.en),
        ...(r.also ? { also: r.also.map(es) } : {}),
      })),
    })),
  };
}

export interface Said {
  by: 'person' | 'player';
  es: string;
  en: string;
}

export interface Talk {
  chat: Chat;
  turn: TalkTurn;
  /** The replies of this turn, mixed, so that the place tells nothing. */
  replies: TalkReply[];
  /** The player knows this talk: the replies are in English. */
  memory: boolean;
  /** Everything that was said, in order. The line of this turn is in it. */
  log: Said[];
  /** Replies of this turn that did not fit. */
  tried: string[];
  /** The player saw the Spanish of the replies in this turn. */
  shown: boolean;
  /** Turns with a reply, and those that needed no help. */
  turns: number;
  clean: number;
  ended: boolean;
}

/** The replies on the screen. From memory, only those that fit: the others are only for choosing. */
function repliesOf(chat: Chat, turn: TalkTurn, memory: boolean): TalkReply[] {
  const replies = memory ? turn.replies.filter((r) => !r.odd) : turn.replies;
  return seededShuffle([...replies], `${chat.id}:${turn.id}`);
}

const heard = (turn: TalkTurn): Said => ({ by: 'person', ...turn.says });

export function startTalk(chat: Chat, memory: boolean): Talk {
  const turn = chat.turns[0]!;
  return {
    chat,
    turn,
    replies: repliesOf(chat, turn, memory),
    memory,
    log: [heard(turn)],
    tried: [],
    shown: false,
    turns: 0,
    clean: 0,
    ended: false,
  };
}

export type TalkAction =
  | { type: 'reply'; reply: TalkReply }
  /** A typed or spoken reply that is none of the replies. */
  | { type: 'missed' }
  /** The player asks for the Spanish of the replies. */
  | { type: 'show' };

export function talkReducer(talk: Talk, action: TalkAction): Talk {
  if (talk.ended) return talk;
  if (action.type === 'show') return { ...talk, shown: true };
  // The words of a missed reply are not kept: the player only tries again.
  if (action.type === 'missed') return { ...talk, tried: [...talk.tried, ''] };
  const { reply } = action;
  if (talk.tried.includes(reply.es)) return talk;
  if (reply.odd) return { ...talk, tried: [...talk.tried, reply.es] };

  const clean = talk.tried.length === 0 && !talk.shown;
  const next = talk.chat.turns.find((t) => t.id === reply.to);
  const after: Talk = {
    ...talk,
    log: [...talk.log, { by: 'player', es: reply.es, en: reply.en }],
    turns: talk.turns + 1,
    clean: talk.clean + (clean ? 1 : 0),
  };
  if (!next) return { ...after, ended: true };
  return {
    ...after,
    turn: next,
    replies: repliesOf(talk.chat, next, talk.memory),
    log: [...after.log, heard(next)],
    tried: [],
    shown: false,
  };
}

export type Match = { reply: TalkReply } | { almost: boolean };

/**
 * Finds the reply that the player typed or said. An exact match wins over a close one, so
 * "Es alto." never becomes "Es alta.".
 */
export function matchReply(
  inputs: readonly string[],
  replies: readonly TalkReply[],
  mode: 'typed' | 'speech',
  zone: number,
): Match {
  let close: TalkReply | null = null;
  let almost = false;
  for (const input of inputs) {
    // An exact reply passes the typed check of the first zone with no note, in every zone.
    for (const reply of replies) {
      const accepted = [reply.es, ...(reply.also ?? [])];
      if (checkAnswer(input, accepted, { mode: 'typed', zone }).verdict === 'correct')
        return { reply };
      const { verdict } = checkAnswer(input, accepted, { mode, zone });
      if (verdict === 'correct' || verdict === 'correct_with_note') close ??= reply;
      else if (verdict === 'almost') almost = true;
    }
  }
  return close ? { reply: close } : { almost };
}

/**
 * Who the player meets next: a random person, not the last one if there is another. The person
 * starts a new talk if they have one. If not, the talk that was longest ago comes back.
 */
export function meet(
  chats: readonly Chat[],
  save: Pick<TalkSave, 'done'>,
  last: string | null,
  random: () => number = Math.random,
): Chat | null {
  const isNew = (c: Chat) => !save.done.includes(c.id);
  const fresh = chats.filter(isNew);
  const others = (list: readonly Chat[]) => list.filter((c) => c.who !== last);
  // Someone with something new to say, then anyone else, then the same person again.
  const from = [others(fresh), others(chats), fresh, chats].find((list) => list.length > 0);
  if (!from) return null;
  const people = [...new Set(from.map((c) => c.who))];
  const who = people[Math.min(people.length - 1, Math.floor(random() * people.length))];
  const theirs = from.filter((c) => c.who === who);
  return theirs.reduce((a, b) => (save.done.indexOf(b.id) < save.done.indexOf(a.id) ? b : a));
}

export function saveAfter(save: TalkSave, id: string): TalkSave {
  return { talks: save.talks + 1, done: [...save.done.filter((d) => d !== id), id] };
}
