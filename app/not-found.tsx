import { BottomNav } from "@/components/BottomNav";
import { Body, Main, Masthead, PillLink } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <Masthead date="" title="길을 잃었어요" />
      <Main top={22}>
        <Body>찾는 화면이 없어요. 주소가 바뀌었거나 지워진 일정·종목일 수 있어요.</Body>
        <PillLink href="/note" variant="solid">
          오늘 노트로 가기
        </PillLink>
      </Main>
      <BottomNav />
    </>
  );
}
