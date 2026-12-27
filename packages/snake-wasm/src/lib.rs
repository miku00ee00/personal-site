use std::collections::VecDeque;
use wasm_bindgen::prelude::*;

mod auto;

#[wasm_bindgen]
#[repr(u8)]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Cell {
    Empty,
    Body,
    Head,
    Food,
}

#[wasm_bindgen]
#[derive(Clone, Copy)]
pub enum Direction {
    Up,
    Down,
    Left,
    Right,
}

#[wasm_bindgen]
pub struct Snake {
    cells: Vec<Cell>,
    body: VecDeque<usize>,
    #[wasm_bindgen(readonly)]
    pub direction: Direction,
    pub auto: bool,
    #[wasm_bindgen(readonly)]
    pub width: usize,
    #[wasm_bindgen(readonly)]
    pub height: usize,
    #[wasm_bindgen(readonly)]
    pub over: bool,
}

#[wasm_bindgen]
impl Snake {
    #[wasm_bindgen(constructor)]
    pub fn new(width: usize, height: usize, random: u32) -> Result<Self, String> {
        if !(8..=32).contains(&width) || !(6..=20).contains(&height) {
            return Err("Invalid board size".into());
        }
        let mut game = Self {
            width,
            height,
            cells: vec![Cell::Empty; width * height],
            body: VecDeque::new(),
            direction: Direction::Right,
            auto: false,
            over: false,
        };
        game.reset(random);
        Ok(game)
    }

    pub fn reset(&mut self, random: u32) {
        let head = (self.height / 2) * self.width + self.width / 2;
        self.direction = Direction::Right;
        self.over = false;
        self.body.clear();
        self.body.extend([head, head - 1, head - 2]);
        self.cells.fill(Cell::Empty);
        self.cells[head] = Cell::Head;
        self.cells[head - 2..head].fill(Cell::Body);
        self.place_food(random);
    }

    #[wasm_bindgen(getter)]
    pub fn score(&self) -> usize {
        self.body.len() - 3
    }

    #[wasm_bindgen(getter)]
    pub fn won(&self) -> bool {
        self.body.len() == self.cells.len()
    }

    pub fn cells(&self) -> *const u8 {
        self.cells.as_ptr().cast()
    }

    /// Head-first cell indices. Read score + 3 entries before mutating the game.
    pub fn trail(&mut self) -> *const usize {
        self.body.make_contiguous().as_ptr()
    }

    pub fn turn(&mut self, direction: Direction) {
        if self.auto {
            return;
        }
        // Check the actual neck, even if several keys arrive between ticks.
        if self.next(direction) != self.body[1] {
            self.direction = direction;
        }
    }

    pub fn step(&mut self, random: u32) {
        if self.over {
            return;
        }
        if self.auto {
            self.direction = self.auto_direction();
        }
        let next = self.next(self.direction);
        let growing = self.cells[next] == Cell::Food;
        if self.collides(next) {
            self.over = true;
            return;
        }

        if !growing {
            self.cells[self.body.pop_back().unwrap()] = Cell::Empty;
        }
        self.cells[self.body[0]] = Cell::Body;
        self.body.push_front(next);
        self.cells[next] = Cell::Head;
        if growing {
            self.place_food(random);
        }
    }
}

impl Snake {
    fn collides(&self, next: usize) -> bool {
        self.cells[next] == Cell::Body && next != *self.body.back().unwrap()
    }

    fn next(&self, direction: Direction) -> usize {
        let head = self.body[0];
        let width = self.width;
        let area = self.cells.len();
        let x = head % width;
        match direction {
            Direction::Up => (head + area - width) % area,
            Direction::Down => (head + width) % area,
            Direction::Left => head - x + (x + width - 1) % width,
            Direction::Right => head - x + (x + 1) % width,
        }
    }

    fn place_food(&mut self, random: u32) {
        if self.won() {
            self.over = true;
            return;
        }
        let slot = random as usize % (self.cells.len() - self.body.len());
        let mut empty = self.cells.iter_mut().filter(|cell| **cell == Cell::Empty);
        *empty.nth(slot).unwrap() = Cell::Food;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const WIDTH: usize = 16;
    const HEIGHT: usize = 12;
    const AREA: usize = WIDTH * HEIGHT;
    const START: usize = WIDTH * (HEIGHT / 2) + WIDTH / 2;

    fn game(random: u32) -> Snake {
        Snake::new(WIDTH, HEIGHT, random).unwrap()
    }

    #[test]
    fn rejects_invalid_sizes_before_allocating() {
        for (width, height) in [(7, 6), (8, 5), (33, 20), (32, 21), (usize::MAX, 20)] {
            assert!(Snake::new(width, height, 0).is_err());
        }
    }

    #[test]
    fn wraps_both_axes_and_resets_on_custom_boards() {
        for (width, height) in [(8, 6), (13, 9), (32, 20)] {
            let mut snake = Snake::new(width, height, 0).unwrap();
            let head = snake.body[0];
            for _ in 0..width {
                snake.step(0);
            }
            assert_eq!(snake.body[0], head);
            snake.turn(Direction::Up);
            for _ in 0..height {
                snake.step(0);
            }
            assert_eq!(snake.body[0], head);
            snake.reset(0);
            assert_eq!(snake.cells.len(), width * height);
            assert_eq!(snake.body[0], head);
            assert_eq!(snake.next(snake.direction), head + 1);
        }
    }

    #[test]
    fn wraps_without_moving_back_into_the_neck() {
        let mut snake = game(0);
        snake.turn(Direction::Up);
        snake.turn(Direction::Left);
        snake.step(0);
        assert_eq!(snake.body[0], START - WIDTH);
        snake.turn(Direction::Right);
        for _ in 0..WIDTH {
            snake.step(0);
        }
        assert_eq!(snake.body[0], START - WIDTH);
        assert_eq!(snake.score(), 0);
        assert!(!snake.over);
    }

    #[test]
    fn eating_grows_the_body_and_replaces_food() {
        // The three starting segments are skipped when choosing an empty cell.
        let mut snake = game((START - 2) as u32);
        assert!(snake.cells[START + 1] == Cell::Food);
        snake.step(0);
        assert_eq!(snake.score(), 1);
        assert!(snake.cells[START + 1] == Cell::Head);
        assert!(snake.cells[START - 2] == Cell::Body);
        assert!(snake.cells[0] == Cell::Food);
    }

    #[test]
    fn trail_is_contiguous_and_head_first_across_a_wrapped_turn() {
        let mut snake = Snake::new(8, 6, 26).unwrap();
        // Grow on the first step, wrap right, then turn up.
        for _ in 0..4 {
            snake.step(0);
        }
        snake.turn(Direction::Up);
        snake.step(0);
        let trail = snake.trail();
        let (body, rest) = snake.body.as_slices();
        assert_eq!(trail, body.as_ptr());
        assert_eq!(body, [16, 24, 31, 30]);
        assert!(rest.is_empty());
    }

    #[test]
    fn the_tail_can_move_out_of_the_way_but_the_body_cannot() {
        for (second_food, collision) in [(0, false), ((START - WIDTH + 1) as u32, true)] {
            let mut snake = game((START - 2) as u32);
            snake.step(second_food);
            for direction in [Direction::Up, Direction::Left, Direction::Down] {
                snake.turn(direction);
                snake.step(0);
            }
            assert_eq!(snake.over, collision);
            if collision {
                let head = snake.body[0];
                snake.step(0);
                assert_eq!(snake.body[0], head);
            }
            snake.reset(0);
            assert_eq!(snake.score(), 0);
            assert_eq!(snake.body[0], START);
            assert!(!snake.over);
        }
    }

    #[test]
    fn eating_the_last_cell_finishes_the_game() {
        let mut snake = game(0);
        snake.body = (0..AREA - 1).rev().collect();
        snake.cells.fill(Cell::Body);
        snake.cells[AREA - 2] = Cell::Head;
        snake.cells[AREA - 1] = Cell::Food;
        snake.step(0);
        assert!(snake.won() && snake.over);
        assert!(!snake.cells.contains(&Cell::Food));
    }
}
