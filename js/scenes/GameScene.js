class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.player = null;
        this.cursors = null;
        this.wasd = null;
        this.playerSpeed = 160;
        this.lastDirection = 'down';
    }

    preload() {
        this.load.image('grass', 'assets/Tilesets/Grass.png');
        this.load.image('hills', 'assets/Tilesets/Hills.png');
        this.load.image('water', 'assets/Tilesets/Water.png');
        this.load.image('tilled_dirt', 'assets/Tilesets/Tilled_Dirt.png');
        
        this.load.spritesheet('character', 'assets/Characters/Basic Charakter Spritesheet.png', {
            frameWidth: 48,
            frameHeight: 48
        });
        
        this.load.spritesheet('character_actions', 'assets/Characters/Basic Charakter Actions.png', {
            frameWidth: 48,
            frameHeight: 48
        });
    }

    create() {
        this.createWorld();
        this.createPlayer();
        this.createAnimations();
        this.setupControls();
        this.setupCamera();
    }

    createWorld() {
        const tileSize = 32;
        const worldWidth = 32;
        const worldHeight = 24;

        for (let x = 0; x < worldWidth; x++) {
            for (let y = 0; y < worldHeight; y++) {
                let tileKey = 'grass';
                
                if (y < 3) {
                    tileKey = 'hills';
                } else if (y > worldHeight - 4) {
                    tileKey = 'water';
                } else if (x > 10 && x < 20 && y > 8 && y < 16) {
                    tileKey = 'tilled_dirt';
                }
                
                const tile = this.add.image(x * tileSize, y * tileSize, tileKey);
                tile.setOrigin(0, 0);
                tile.setDisplaySize(tileSize, tileSize);
            }
        }
    }

    createPlayer() {
        console.log(this.anims, "asdasd");
        this.player = this.physics.add.sprite(400, 300, 'character');
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1.5);
        
        this.physics.world.setBounds(0, 0, 1024, 768);
    }

    createAnimations() {
        this.anims.create({
            key: 'idle_down',
            frames: this.anims.generateFrameNumbers('character', { start: 0, end: 0 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_down',
            frames: this.anims.generateFrameNumbers('character', { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_up',
            frames: this.anims.generateFrameNumbers('character', { start: 4, end: 7 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_left',
            frames: this.anims.generateFrameNumbers('character', { start: 8, end: 11 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'walk_right',
            frames: this.anims.generateFrameNumbers('character', { start: 12, end: 15 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_up',
            frames: this.anims.generateFrameNumbers('character', { start: 4, end: 4 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_left',
            frames: this.anims.generateFrameNumbers('character', { start: 8, end: 8 }),
            frameRate: 1,
            repeat: -1
        });

        this.anims.create({
            key: 'idle_right',
            frames: this.anims.generateFrameNumbers('character', { start: 12, end: 12 }),
            frameRate: 1,
            repeat: -1
        });
    }

    setupControls() {
        this.cursors = this.input.keyboard.createCursorKeys();
        
        this.wasd = this.input.keyboard.addKeys('W,S,A,D');
    }

    setupCamera() {
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setZoom(1);
    }

    update() {
        this.handlePlayerMovement();
    }

    handlePlayerMovement() {
        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;
        const up = this.cursors.up.isDown || this.wasd.W.isDown;
        const down = this.cursors.down.isDown || this.wasd.S.isDown;

        let velocityX = 0;
        let velocityY = 0;
        let currentAnimation = null;

        console.log(left, right, up, down, "asdasd");

        if (left && up) {
            velocityX = -this.playerSpeed * 0.7;
            velocityY = -this.playerSpeed * 0.7;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (left && down) {
            velocityX = -this.playerSpeed * 0.7;
            velocityY = this.playerSpeed * 0.7;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (right && up) {
            velocityX = this.playerSpeed * 0.7;
            velocityY = -this.playerSpeed * 0.7;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (right && down) {
            velocityX = this.playerSpeed * 0.7;
            velocityY = this.playerSpeed * 0.7;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (left) {
            velocityX = -this.playerSpeed;
            currentAnimation = 'walk_left';
            this.lastDirection = 'left';
        } else if (right) {
            velocityX = this.playerSpeed;
            currentAnimation = 'walk_right';
            this.lastDirection = 'right';
        } else if (up) {
            velocityY = -this.playerSpeed;
            currentAnimation = 'walk_up';
            this.lastDirection = 'up';
        } else if (down) {
            velocityY = this.playerSpeed;
            currentAnimation = 'walk_down';
            this.lastDirection = 'down';
        } else {
            const idleDirection = this.lastDirection || 'down';
            currentAnimation = `idle_${idleDirection}`;
        }

        this.player.setVelocity(velocityX, velocityY);
        
        if (currentAnimation) {
            this.player.anims.play(currentAnimation, true);
        }
    }
}