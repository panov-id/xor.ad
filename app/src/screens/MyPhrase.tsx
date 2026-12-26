// One's own phrase in the redesign (docs/design/canvas/redesign/src/feed.html: my-phrase, my-phrase-checking), its end (phrase-faded) and the
// moderator's refusal over the composer (phrase-rejected). The node has no count of talks per phrase and extends only a lost,
// so those two parts are not here (brief 02.11). Testids: back, text, takedown, takedown-refused, my-phrase-*.
import { type ReactNode, useEffect, useState } from "react";
import { label, say } from "../i18n";
import { AdSlot } from "../nd4/screens/ad.gen";
import { adFor } from "../shell/ads";
import type { AdSpec } from "../shell/ads-logic";
import { useMinWidth } from "../shell/useMinWidth";
import { Button, Card, Foot, Ico, Life, Orb, Round, RwScreen, Stack, Top, Typing } from "../rw";
import { BigPhrase, Middle, Opened, part } from "./card-parts";
import { useHowItWorks } from "./feed-parts";
import { langOf, ownFade, ownFaded, ownLeft } from "./feed-logic";
import { PHRASE_LIFE_SECONDS } from "@sdk/life.ts";

/** Screen 38 `phrase-rejected`: the moderator's refusal, over the composer; the phrase is not kept by the node, the words are still the composer's. */
export function PhraseRejected({ text, why, onBack, onDelete, onEdit }: { text: string; why: string; onBack: () => void; onDelete: () => void; onEdit: () => void }) {
  return (
    <RwScreen name="phrase-rejected" title={say("app.my.title")} tab="feed" sub>
      <Top title={say("app.my.title")} onBack={onBack} col />
      <Middle>
        <BigPhrase text={text} testid="rejected-text" />
        <Card>
          <h2 className="rw-h2" data-testid="rejected-head">{say("app.rejected.head")}</h2>
          <p className="rw-lead" role="alert" data-testid="refused">{why}</p>
        </Card>
        <Foot>
          <Button kind="danger" icon="trash" onClick={onDelete} data-testid="rejected-delete">{say("app.rejected.delete")}</Button>
          <Button icon="write" onClick={onEdit} data-testid="rejected-edit">{say("app.rejected.edit")}</Button>
        </Foot>
      </Middle>
    </RwScreen>
  );
}

function Screen({ onBack, title, line, newText, onNew, ad }: { onBack: () => void; title: string; line: string; newText: string; onNew: () => void; ad?: AdSpec }) {
  return (
    <>
      <Top title={title} onBack={onBack} col />
      <Middle>
        <Card className="rw-feed-end"><Stack gap={16} center><Orb icon="fade" /><p className="rw-lead" data-testid="faded-line">{line}</p></Stack></Card>
        <AdSlot ad={ad} />
        <Button icon="write" onClick={onNew} data-testid="faded-new">{newText}</Button>
      </Middle>
    </>
  );
}
/** Screen 39 `phrase-faded`: one's own phrase past its end. The node gives the likes it had; «say it again» waits (brief 02.11). */
function PhraseFaded({ likes, pane, onBack, onNew }: { likes: number; pane: boolean; onBack: () => void; onNew: () => void }) {
  return (
    <Opened name="phrase-faded" title={say("app.faded.title")} pane={pane}>
      <Screen onBack={onBack} title={say("app.faded.title")} line={say("app.faded.line", { n: likes })} newText={say("app.faded.new")} onNew={onNew} ad={adFor("phrase-faded")} />
    </Opened>
  );
}

const Tag = ({ checking }: { checking: boolean }): ReactNode => (
  <p className="rw-line rw-lbl rw-ink rw-feed-tag" data-gap="8" data-testid="my-phrase-tag">{say(checking ? "app.my.checking" : "app.my.tag")}{checking && <span aria-hidden="true"><Typing label="" /></span>}</p>
);

export function MyPhrase({ text, lang, checking, expiresAt, likes, refusedStatus, deleting, onBack, onDelete, onNew }: {
  text: string; lang?: string; checking: boolean; expiresAt?: number; likes: number; refusedStatus: number | null; deleting?: boolean; onBack: () => void; onDelete?: () => void; onNew?: () => void;
}) {
  const desk = useMinWidth("--bp-desktop"), howItWorks = useHowItWorks();
  // the screen turns to «faded» at the phrase's end, even when it is left open
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (expiresAt === undefined || ownFaded(expiresAt, Date.now())) return;
    const timer = setTimeout(() => setNow(Date.now()), expiresAt * 1000 - Date.now() + 50);
    return () => clearTimeout(timer);
  }, [expiresAt, now]);
  if (onNew && ownFaded(expiresAt, now)) return <PhraseFaded likes={likes} pane={desk} onBack={onBack} onNew={onNew} />;
  const left = ownLeft(expiresAt, Date.now());
  const refused = refusedStatus !== null;
  const lives = { h: Math.floor(PHRASE_LIFE_SECONDS / 3600), m: Math.floor((PHRASE_LIFE_SECONDS % 3600) / 60) };
  return (
    <Opened name="my-phrase" title={say("app.my.title")} pane={desk} data-state={checking ? "checking" : "published"}>
      <Top title={say("app.my.title")} onBack={onBack} backLabel={label("common.back")} col>
        <Round kind="help" label={say("app.help.label")} onClick={() => howItWorks("my-phrase-help", [say("app.compose.sub", lives), say("app.my.note")])} data-testid="my-phrase-help-open" />
      </Top>
      <Middle>
        <BigPhrase text={text} lang={langOf(lang)} tag={<Tag checking={checking} />}>
          {left && <Life left={part(ownFade(left.left))} data-testid="my-phrase-fade">{left.h ? say("app.my.left_hm", { h: left.h, m: left.m }) : say("app.my.left_m", { m: left.m })}</Life>}
        </BigPhrase>
        <Card className="rw-feed-count">
          <span className="rw-orb" aria-hidden="true"><Ico name="hand" size={28} /></span>
          <p><b data-testid="my-phrase-likes">{likes}</b> <span className="rw-sub">{say("app.my.liked")}</span></p>
        </Card>
        {refused
          ? <p className="rw-bad" role="alert" data-testid="takedown-refused">{say("feed.takedownRefused", { status: refusedStatus })}</p>
          : <p className="rw-sub rw-feed-line" data-testid="my-phrase-note">{say("app.my.note")}</p>}
        {onDelete && <Foot><Button kind="danger" icon="trash" wait={deleting} onClick={onDelete} data-testid="takedown">{say("app.my.delete")}</Button></Foot>}
      </Middle>
    </Opened>
  );
}
