# Nordic Throne Escape

TAFL – Medieval Strategy Board Game

Build a responsive web application (PWA) for playing a traditional Hnefatafl-style strategy board game, designed for both desktop computers and mobile devices.

The visual identity should be medieval and elegant, with a wooden game board, illustrated pieces, and an atmosphere inspired by historical Nordic board games. The interface should have its own identity, inspired by Arkana Crafts.

1. Main objective

Create a fully functional board game with:

Human vs Human (two players on one device).

Human vs Computer (AI opponent, to be implemented in a later development phase).

Responsive interface for desktop, tablet, and mobile.

A clean, intuitive interface without unnecessary menus or visual clutter.

Prioritize implementing the game board and its rules correctly before developing advanced AI features.

2. Board configuration

Board size: 11 × 11 squares.

Total pieces: 37.

24 black attacker pieces.

12 white defender pieces.

1 king, belonging to the defenders.

Four corner squares are special escape squares.

The central square is the throne.

The starting formation must follow a symmetrical traditional 11×11 Hnefatafl arrangement, with the king in the center, defenders surrounding him, and attackers positioned around the edges.

3. Movement rules

All pieces move like a rook in chess:

They can move horizontally or vertically.

They can move any number of empty squares.

They cannot move diagonally.

They cannot jump over other pieces.

A piece cannot land on an occupied square.

Special squares:

Only the king can enter the four corner escape squares.

Normal pieces cannot enter the corner squares.

The throne is reserved for the king.

Other pieces cannot enter the throne.

All special-square restrictions must be enforced when calculating legal moves.

4. Capturing rules

A piece is captured when it becomes trapped between two opposing forces in a straight horizontal or vertical line.

Captures happen by flanking, not by moving onto an occupied square.

Diagonal positioning does not count as a capture.

Captures should be evaluated after each move.

Captured pieces are immediately removed from the board.

The four corner escape squares act as neutral wildcard elements for flanking captures, but only when the pieces are aligned in a straight horizontal or vertical line.

The central throne does not act as a wildcard capture element.

The king follows the same basic flanking capture rule as other pieces.

5. Victory conditions

White defenders win when the king reaches any of the four corner escape squares.

Black attackers win when they successfully capture the king by flanking him.

When a victory condition is met:

End the game.

Display a clear victory message.

Provide an option to start a new game.

6. Player interaction

Implement an intuitive touch-and-click system:

The player selects one of their pieces.

All legal destination squares are highlighted.

The player selects one of the highlighted squares.

The piece moves to that square.

Captures are evaluated.

The turn changes to the opposing player.

Additional requirements:

Tapping an invalid square should not cause an illegal move.

Selecting another friendly piece should update the selection.

Tapping the selected piece again should cancel the selection.

Legal movement indicators must be clearly visible on both desktop and mobile.

Prevent players from moving the opponent's pieces.

7. Interface and visual design

Create a polished medieval board-game interface.

Visual direction:

Dark wood and aged parchment.

Medieval-inspired typography.

Distinctive black attacker pieces and white defender pieces.

A visually recognizable king piece.

Four clearly identifiable escape squares.

A central throne with a unique design.

Subtle visual feedback for selected pieces, legal moves, captures, and turns.

The board must remain usable and visually clear on small screens.

8. Technical architecture

Keep game logic separate from visual presentation.

Organize the project so that:

Board coordinates and initial piece placement are independent modules.

Movement validation is independent from the interface.

Capture detection is independent from movement.

Victory conditions are handled separately.

The interface only displays the current game state and sends player actions to the game logic.

Use a clear and maintainable structure that allows future expansion.

9. Development priorities

For the first development phase, focus on:

Rendering the complete 11×11 board.

Placing all pieces in their correct starting positions.

Selecting pieces.

Highlighting legal moves.

Moving pieces correctly.

Detecting and resolving captures.

Detecting victory conditions.

Supporting local two-player matches.

Do not prioritize advanced AI, online multiplayer, accounts, rankings, or unnecessary additional systems at this stage.

The priority is a stable, correctly functioning TAFL game with an attractive interface and accurate rules.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ff38906f-d68f-42cd-a616-5aef89141869).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
