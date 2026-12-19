'use strict';

(function() {
    let appDiv = document.querySelector('.puzzle');
    let piecesDiv = appDiv?.querySelector('.puzzle__pieces');
    let boardDiv = appDiv?.querySelector('.board');
    let progressDiv = appDiv?.querySelector('.puzzle__progress')
    let resultDiv = appDiv?.querySelector('.puzzle__result');
    let restartBtn = appDiv?.querySelector('.puzzle__restart');

    let cols = 9;
    let rows = 6;
    let tileSize = 50;
    let totalPieces = cols * rows;

    const images = [
        './puzzle.jpg',
        './puzzle2.jpg',
        './puzzle3.jpg',
        './puzzle4.jpg',
        './puzzle5.jpg',
    ];

    let lastImageIndex = -1;
    let imageUrl = images[0];

    function pickRandomImage() {
        if (images.length === 1) {
            imageUrl = images[0];
            return imageUrl;
        }

        let nextIndex;
        do {
            nextIndex = Math.floor(Math.random() * images.length);
        } while (nextIndex === lastImageIndex);

        lastImageIndex = nextIndex;
        imageUrl = images[nextIndex];
        return imageUrl;
    }

    let cells = [];
    let pieces = [];
    let gameStopped = false;

    let draggingPiece = null;
    let dragStartRect = null;
    let ox = 0;
    let oy = 0;
    let hoveredCell = null;

    appDiv?.style.setProperty('--cols', cols);
    appDiv?.style.setProperty('--rows', rows);
    appDiv?.style.setProperty('--tile-size', tileSize + 'px');

    function updateProgress() {
        let correctCount = 0;
        pieces.forEach(piece => {
            let parent = piece.parentElement;
            if (parent && parent.classList.contains('board__cell')) {
                if (Number(parent.dataset.index) === Number(piece.dataset.index)) {
                    correctCount++;
                }
            }
        });
        if (progressDiv) {
            progressDiv.textContent = `${correctCount} / ${totalPieces}`;
        }
        if (!gameStopped && correctCount === totalPieces) {
            gameStopped = true;
            resultDiv?.classList.add('puzzle__result--win');
        }
    }

    function createBoard() {
        boardDiv.innerHTML = '';
        cells = [];

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                let cell = document.createElement('div');
                cell.classList.add('board__cell');
                cell.dataset.index = String(y * cols + x);
                boardDiv.append(cell);
                cells.push(cell);
            }
        }
    }

    function applyCurrentImage() {
        pieces.forEach(piece => {
            piece.style.backgroundImage = `url("${imageUrl}")`;
        });
    }

    function createPieces() {
        piecesDiv.innerHTML = '';
        pieces = [];

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                let piece = document.createElement('div');
                piece.classList.add('piece', 'movable', 'piece--scattered');
                piece.dataset.index = String(y * cols + x);
                piece.style.backgroundImage = `url("${imageUrl}")`;
                piece.style.backgroundPosition = `${-x * tileSize}px ${-y * tileSize}px`;
                pieces.push(piece);
            }
        }
        scatterPieces();
    }

    function scatterPieces() {
        let areaRect = piecesDiv.getBoundingClientRect()
        let maxX = Math.max(0, areaRect.width - tileSize);
        let maxY = Math.max(0, areaRect.height - tileSize);

        let shuffled = pieces.slice().sort(() => Math.random() - 0.5);
        shuffled.forEach(piece => {
            piece.classList.remove('piece--placed', 'piece--dragging', 'moving');
            piece.classList.add('piece--scattered');
            piece.style.left = Math.floor(Math.random() * maxX) + 'px';
            piece.style.top = Math.floor(Math.random() * maxY) + 'px';
            piecesDiv.append(piece);
        });
    }

    function clearHoveredCell() {
        if (hoveredCell) {
            hoveredCell.classList.remove('board__cell--over');
            hoveredCell = null;
        }
    }

    function findCellAt(clientX, clientY) {
        for (let cell of cells) {
            let rect = cell.getBoundingClientRect();
            if (
                clientX >= rect.left &&
                clientX <= rect.right &&
                clientY >= rect.top &&
                clientY <= rect.bottom
            ) {
                return cell;
            }
        }
        return null;
    }

    function preventScroll(e) {
        e.preventDefault();
    }

    function clampToViewport(piece, left, top) {
        let maxLeft = Math.max(0, window.innerWidth - piece.offsetWidth);
        let maxTop = Math.max(0, window.innerHeight - piece.offsetHeight);
        let clampedLeft = Math.min(maxLeft, Math.max(0, left));
        let clampedTop = Math.min(maxTop, Math.max(0, top));
        piece.style.left = clampedLeft + 'px';
        piece.style.top = clampedTop + 'px';
    }

    function getEventPoint(e, useChangedTouches = false) {
        if (e.touches && e.touches.length) {
            return e.touches[0];
        }
        if (useChangedTouches && e.changedTouches && e.changedTouches.length) {
            return e.changedTouches[0];
        }
        return e;
    }

    function startDragging(e) {
        if (gameStopped) return;
        if (e.type === 'mousedown' && e.button !== 0) return;

        let s = e.target.closest('.movable');
        if (!s) return;

        if (draggingPiece) return;

        e.preventDefault();

        let isTouch = e.type === 'touchstart';
        let point = getEventPoint(e, false);
        ox = point.clientX;
        oy = point.clientY;

        let rect = s.getBoundingClientRect();
        let bgPos = s.style.backgroundPosition;

        draggingPiece = s;
        dragStartRect = rect;

        s.classList.remove('piece--placed', 'piece--scattered');
        s.classList.add('moving', 'piece--dragging');
        s.style.width = tileSize + 'px';
        s.style.height = tileSize + 'px';
        s.style.backgroundImage = `url("${imageUrl}")`;
        s.style.backgroundSize = `${cols * tileSize}px ${rows * tileSize}px`;
        s.style.backgroundPosition = bgPos;
        s.style.left = rect.left + 'px';
        s.style.top = rect.top + 'px';

        document.body.append(s);

        if (isTouch) {
            window.addEventListener('touchmove', mouseMove, { passive: false });
            window.addEventListener('touchend', mouseUp);
            window.addEventListener('touchcancel', mouseUp);
            window.addEventListener('wheel', preventScroll, { passive: false });
        } else {
            window.addEventListener('mousemove', mouseMove);
            window.addEventListener('mouseup', mouseUp);
        }
    }

    function mouseMove(e) {
        if (!draggingPiece) return;
        if (e.type === 'touchmove') {
            e.preventDefault();
        }

        let point = getEventPoint(e, true);
        let dx = point.clientX - ox;
        let dy = point.clientY - oy;

        let nextLeft = dragStartRect.left + dx;
        let nextTop = dragStartRect.top + dy;
        clampToViewport(draggingPiece, nextLeft, nextTop);

        let cell = findCellAt(point.clientX, point.clientY);
        if (cell !== hoveredCell) {
            clearHoveredCell();
            if (cell) {
                cell.classList.add('board__cell--over');
                hoveredCell = cell;
            }
        }
    }

    function mouseUp(e) {
        if (!draggingPiece) return;

        window.removeEventListener('mousemove', mouseMove);
        window.removeEventListener('mouseup', mouseUp);
        window.removeEventListener('touchmove', mouseMove);
        window.removeEventListener('touchend', mouseUp);
        window.removeEventListener('touchcancel', mouseUp);
        window.removeEventListener('wheel', preventScroll);

        let s = draggingPiece;
        let startRect = dragStartRect;
        draggingPiece = null;
        dragStartRect = null;

        clearHoveredCell();
        s.classList.remove('moving', 'piece--dragging');

        let point = getEventPoint(e, true);
        let z = findCellAt(point.clientX, point.clientY);

        if (z) {
            let existingPiece = z.querySelector('.piece');
            if (existingPiece) {
                placeInSidebar(existingPiece);
            }
            s.classList.add('piece--placed');
            s.style.left = '';
            s.style.top = '';
            z.append(s);
        } else {
            let dropLeft = startRect ? startRect.left + (point.clientX - ox) : point.clientX - tileSize / 2;
            let dropTop = startRect ? startRect.top + (point.clientY - oy) : point.clientY - tileSize / 2;
            placeInSidebar(s, dropLeft, dropTop);
        }

        updateProgress();
    }

    function placeInSidebar(piece, fixedLeft, fixedTop) {
        let areaRect = piecesDiv.getBoundingClientRect();
        let maxX = Math.max(0, areaRect.width - tileSize);
        let maxY = Math.max(0, areaRect.height - tileSize);

        let left;
        let top;

        if (typeof fixedLeft === 'number' && typeof fixedTop === 'number') {
            left = Math.min(maxX, Math.max(0, fixedLeft - areaRect.left));
            top = Math.min(maxY, Math.max(0, fixedTop - areaRect.top));
        } else {
            left = Math.floor(Math.random() * maxX);
            top = Math.floor(Math.random() * maxY);
        }

        piece.classList.remove('piece--placed', 'moving', 'piece--dragging');
        piece.classList.add('piece--scattered');
        piece.style.left = left + 'px';
        piece.style.top = top + 'px';
        piecesDiv.append(piece);
    }

    function resetGame() {
        gameStopped = false;
        resultDiv?.classList.remove('puzzle__result--win');
        clearHoveredCell();
        pickRandomImage();
        applyCurrentImage();
        scatterPieces();
        updateProgress();
    }

    appDiv.addEventListener('mousedown', startDragging);
    appDiv.addEventListener('touchstart', startDragging, { passive: false });
    restartBtn?.addEventListener('click', resetGame);

    createBoard();
    pickRandomImage();
    createPieces();
    updateProgress();
})();