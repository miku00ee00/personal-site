use super::{Cell, Direction, Snake};

impl Snake {
    // Number the cells along a closed path, starting on the snake's initial row.
    fn rank(&self, cell: usize) -> usize {
        let x = cell % self.width;
        let y = (cell / self.width + self.height - self.height / 2) % self.height;
        // Prefer an even row count. On odd-by-odd boards use the shorter axis as columns.
        let (x, y, cols, rows) =
            if self.height % 2 == 1 && (self.width.is_multiple_of(2) || self.width > self.height) {
                (y, x, self.height, self.width)
            } else {
                (x, y, self.width, self.height)
            };

        // For odd rows, shift the start left once per row until it wraps back.
        // The remaining rows come in pairs that can simply zigzag.
        let offset = if rows % 2 == 1 && y < cols {
            (x + y) % cols
        } else if (rows - y).is_multiple_of(2) {
            x
        } else {
            cols - 1 - x
        };
        y * cols + offset
    }

    pub(super) fn auto_direction(&self) -> Direction {
        let area = self.cells.len();
        let head = self.rank(self.body[0]);
        let distance = |cell| (self.rank(cell) + area - head) % area;
        // Take shortcuts only up to the food or the nearest body segment.
        let limit = self
            .cells
            .iter()
            .enumerate()
            .filter(|(_, cell)| matches!(cell, Cell::Body | Cell::Food))
            .map(|(index, _)| distance(index))
            .min()
            .unwrap();

        [
            Direction::Up,
            Direction::Down,
            Direction::Left,
            Direction::Right,
        ]
        .into_iter()
        .filter(|&direction| !self.collides(self.next(direction)))
        .max_by_key(|&direction| {
            let ahead = distance(self.next(direction));
            // A manual player may have left the path blocked. Rejoin it as close as possible.
            if ahead <= limit {
                area + ahead
            } else {
                area - ahead
            }
        })
        .unwrap_or(self.direction)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_board_has_a_closed_path_in_starting_body_order() {
        for width in 8..=32 {
            for height in 6..=20 {
                let snake = Snake::new(width, height, 0).unwrap();
                let mut path = vec![usize::MAX; width * height];
                for cell in 0..path.len() {
                    path[snake.rank(cell)] = cell;
                }
                assert!(!path.contains(&usize::MAX));
                for (&a, &b) in path.iter().zip(path.iter().cycle().skip(1)) {
                    let dx = (a % width).abs_diff(b % width);
                    let dy = (a / width).abs_diff(b / width);
                    assert_eq!(dx.min(width - dx) + dy.min(height - dy), 1);
                }
                assert!(
                    snake
                        .body
                        .iter()
                        .rev()
                        .map(|&cell| snake.rank(cell))
                        .is_sorted()
                );
            }
        }
    }

    #[test]
    fn auto_fills_even_and_odd_boards() {
        for (width, height) in [(8, 6), (8, 7), (9, 13), (13, 9), (16, 12)] {
            let mut snake = Snake::new(width, height, 0).unwrap();
            snake.auto = true;
            for tick in 0..(width * height).pow(2) {
                snake.step((tick as u32).wrapping_mul(2654435761));
                if snake.over {
                    break;
                }
            }
            assert!(snake.won(), "{width}x{height}");
        }
    }

    #[test]
    fn auto_survives_reset_and_ignores_steering_until_disabled() {
        let mut snake = Snake::new(16, 12, 0).unwrap();
        assert!(!snake.auto);
        snake.auto = true;
        snake.reset(0);
        assert!(snake.auto);
        let above = snake.next(Direction::Up);
        snake.turn(Direction::Up);
        assert!(snake.auto);
        assert!(matches!(snake.direction, Direction::Right));
        snake.auto = false;
        snake.turn(Direction::Up);
        snake.step(0);
        assert!(!snake.auto);
        assert_eq!(snake.body[0], above);
        snake.turn(Direction::Right);
        snake.step(0);
        // The next cell on the path is now the neck.
        snake.auto = true;
        snake.step(0);
        assert!(!snake.over);
    }
}
