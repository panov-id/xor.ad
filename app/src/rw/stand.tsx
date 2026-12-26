// The stand's build only (VITE_STAND=1): the redesign's parts on sample data, /stand/rw-kit, rw-feed, rw-states, rw-loading, rw-pin, rw-hello, rw-sheet.
import { useState } from "react";
import {
  Area, Badge, Bubble, Button, Card, Check, Chip, Chips, Count, Empty, Fab, Face, Failed, Field, Fill, Foot, Form, Group, Halves, Hello, Ico, Key, Keys, Life, Line, List, Loading,
  Notice, nth, Orb, Over, PinDots, Place, Round, Row, RwScreen, Say, saySize, Seg, Sheet, Square, Squares, Stack, Stat, Steps, Tile, TileFoot, Tiles, Top, Two, Typing,
} from "./index";

const none = () => {};
const PHRASES = ["Кто на прогулку у реки вечером?", "Рисуем в парке в шесть. Карандаш и плохое настроение с собой, исправим оба, пока не съели комары, а потом пойдём пить чай",
  "Où trouver un bon ramen ? 🍜", "Fútbol el domingo ⚽", "Собака ищет друга 🐕", "მეზობლებო, ვინმეს აქვს ველოსიპედის ტუმბო?", "Кто на кофе у моря? Шучу, моря тут нет, но река тоже подойдёт 😄", "Κάποιος για τάβλι απόψε; 🎲"];

const talks = <><h2 className="rw-h2">Беседы</h2><Row icon="talks" title="Нино, 33" note="Тогда у фонтана в семь?" onClick={none} /><Row icon="g-chess" title="Саша, 45" note="Ваш ход" onClick={none} /></>;
const help = <Round kind="help" label="Помощь" onClick={none} />;

function Kit() {
  const [km, setKm] = useState(1), [name, setName] = useState("Нино"), [text, setText] = useState("Ищу пару в шахматы у Сололаки"), [on, setOn] = useState(true), [agree, setAgree] = useState(true);
  return (
    <RwScreen name="rw-kit" title="Детали" aside={talks} asideLabel="Беседы">
      <Top title="Детали" note="Тбилиси" onBack={none}>{help}<Round icon="more" label="Ещё" onClick={none} /></Top>
      <Fill>
        <Two>
          <Stack gap={16}>
            <Card className="rw-rise"><p className="rw-lbl">Алекс говорит</p><Say>Ищу пару в шахматы у Сололаки</Say><Life left={0.7}>гаснет через 4 ч 13 мин</Life></Card>
            <Field label="Имя" value={name} onChange={setName} count={`${name.length} / 24`} icon="me" />
            <Field label="Возраст" value="12" onChange={none} bad="Можно с 18 лет" />
            <Area label="Фраза" value={text} onChange={setText} count={`${text.length} / 128`} />
            <Seg label="Радиус" value={km} onPick={setKm} choices={[{ value: 0.3, label: "300 м" }, { value: 1, label: "1 км" }, { value: 3, label: "3 км" }, { value: 10, label: "10 км" }]} />
            <Seg inline label="Что это" value="phrase" onPick={none} choices={[{ value: "phrase", label: "Фраза", icon: "phrase" }, { value: "lost", label: "Пропал", icon: "alert" }, { value: "found", label: "Нашёл", icon: "good" }]} />
            <Check checked={agree} onChange={setAgree}>Принимаю условия и приватность</Check>
          </Stack>
          <Stack gap={16}>
            <List><Row icon="bell" title="Уведомления" note="Беседы и столы" on={on} onClick={() => setOn(!on)} /><Row icon="shield" title="Безопасность" go onClick={none} /><Row icon="place" title="Место" value="Тбилиси" go onClick={none} /><Row icon="trash" title="Стереть всё" tone="danger" onClick={none} /></List>
            <Row card icon="talks" title="Сообщения" note="в ваших беседах" on={!on} onClick={() => setOn(!on)} />
            <Squares><Square icon="eye" title="Кого я вижу" note="21+" onClick={none} /><Square icon="block" title="Заблокировать" tone="danger" onClick={none} /><Square pick on icon="g-chess" title="Шахматы" onClick={none} /><Square pick icon="g-tavli" title="Нарды" onClick={none} /></Squares>
            <Chips><Chip on icon="hand" onClick={none}>3</Chip><Chip icon="alone" onClick={none}>один</Chip><Chip>по-русски</Chip><Badge icon="alert">Пропал</Badge><Badge tone="quiet">закончен</Badge><Count>4</Count></Chips>
            <Notice icon="info"><b>Место не точное</b>Соседи видят только круг.</Notice>
            <Line><Face>Н</Face><Stat value="128">сканов</Stat><Group n="1" on>K7QM</Group><Group n="2" shut>••••</Group></Line>
            <Bubble>Река звучит хорошо</Bubble><Bubble mine>Тогда в девять у моста</Bubble><Bubble><Typing label="Нино пишет" /></Bubble>
          </Stack>
        </Two>
      </Fill>
      <Foot><Button kind="soft" fit onClick={none}>Позже</Button><Button icon="talks" onClick={none}>Поговорим</Button></Foot>
      <Foot><Button kind="danger" onClick={none}>Закончить</Button><Button off onClick={none}>Дальше</Button><Button wait onClick={none}>Шлём</Button></Foot>
    </RwScreen>
  );
}

const Head = () => <Top><Place note="1 км" onClick={none}>Тбилиси</Place><Round icon="hand" label="Понравилось" onClick={none} /><Round icon="search" label="Поиск" onClick={none} />{help}</Top>;

export function RwStand({ pane }: { pane: string }) {
  if (pane === "feed") return (
    <RwScreen name="rw-feed" title="Лента" aside={talks} asideLabel="Беседы">
      <Head />
      <Fill><Tiles>{[...PHRASES, ...PHRASES].map((p, i) => <Tile key={i} className="rw-rise" style={nth(i)} on={i === 4} onClick={none}><Say size={saySize(p)}>{p}</Say><TileFoot likes={i % 5 || ""} liked={i === 0} /></Tile>)}</Tiles></Fill>
      <Fab label="Сказать" onClick={none} />
    </RwScreen>
  );
  if (pane === "states") return (
    <RwScreen name="rw-states" title="Сбой" aside={<Empty icon="talks" title="Бесед пока нет" text="Они появятся, когда оба скажут «да»." />} asideLabel="Беседы">
      <Head />
      <Over><Failed title="Нет связи" text="Фразы появятся, когда связь вернётся." onAgain={none}><p className="rw-lbl">Мы и сами попробуем ещё раз.</p></Failed></Over>
    </RwScreen>
  );
  if (pane === "loading") return (
    <RwScreen name="rw-loading" title="Загрузка" aside={<Loading kind="lines">Беседы…</Loading>}>
      <Head />
      <Fill><Loading kind="rows">Открываем точку…</Loading></Fill>
    </RwScreen>
  );
  if (pane === "pin") return (
    <RwScreen name="rw-pin" title="Сменить ПИН">
      <Top title="Сменить ПИН" onBack={none}>{help}</Top>
      <Halves mid>
        <Fill mid><Stack gap={16} center><Orb icon="lock" /><h2 className="rw-h1">Нынешний ПИН</h2><p className="rw-lead">Потом придумаете новый.</p></Stack></Fill>
        <Form><Fill mid><PinDots value="123" /><Keys onKey={none} first={<Key label="Показать цифры" icon="eye" onClick={none} />} /></Fill></Form>
      </Halves>
    </RwScreen>
  );
  if (pane === "hello") return (
    <RwScreen name="rw-hello" title="Кто вы?">
      <Halves>
        <Hello className="rw-no-phone" line="Люди с вашей улицы." />
        <Form>
          <Top onBack={none}><Steps now={2} of={3} label="Шаг 2 из 3" /></Top>
          <Fill><Stack gap={8}><h1 className="rw-h1">Кто вы?</h1><p className="rw-sub">Соседи увидят это, только когда вы оба поставите лайк.</p></Stack><Field label="Имя" value="Нино" onChange={none} /></Fill>
          <Foot rows><Button onClick={none}>Дальше</Button><Button kind="soft" onClick={none}>У меня есть код</Button></Foot>
        </Form>
      </Halves>
    </RwScreen>
  );
  if (pane === "sheet") return (
    <RwScreen name="rw-sheet" title="Беседа">
      <Head />
      <Fill mid col><Stack center gap={16}><Orb icon="hand" hero wave big /><h1 className="rw-h1">Вы оба за</h1></Stack></Fill>
      <Sheet title="Беседа" onClose={none} testid="stand-sheet">
        <Squares><Square icon="clock" title="Угаснет после" onClick={none} /><Square icon="dice" title="Игра" onClick={none} /><Square icon="keys" title="Новые ключи" onClick={none} /><Square icon="close" title="Закончить беседу" tone="danger" onClick={none} /></Squares>
        <p className="rw-line rw-sub"><Ico name="lock" />Ключи только у вас двоих.</p>
      </Sheet>
    </RwScreen>
  );
  return <Kit />;
}
