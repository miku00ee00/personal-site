import { createRegistry } from "../commands.helper";
import { cat, ls, pwd, wc } from "./files.command";
import { useNavigationCommands } from "./navigation.hook";
import { clear, echo, history, logout } from "./session.command";
import { miku } from "./site.command";
import { useLampCommand, useMusicCommand } from "./site.hook";
import { snake } from "./snake.command";

export const useCommands = () => {
  const navigation = useNavigationCommands();
  const lamp = useLampCommand();
  const music = useMusicCommand();

  return createRegistry([
    ls,
    pwd,
    cat,
    wc,
    ...navigation,
    echo,
    clear,
    history,
    logout,
    lamp,
    music,
    snake,
    miku,
  ]);
};
