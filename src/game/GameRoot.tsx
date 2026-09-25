import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import LibraryScene from './scenes/LibraryScene';

interface GameRootProps {
  locations: any[];
  avatar: any;
  onEnterLocation: (locationId: string) => void;
}

export default function GameRoot({ locations, avatar, onEnterLocation }: GameRootProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#1a0f08',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: '100%',
        height: '100%',
      },
      render: { antialias: true },
      scene: [LibraryScene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    game.events.once('ready', () => {
      game.scene.start('LibraryScene', { locations, avatar, onEnterLocation });
    });

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scene = gameRef.current?.scene.getScene('LibraryScene') as any;
    if (scene && locations.length) {
      scene.scene.restart({ locations, avatar, onEnterLocation });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations.length, avatar?.base_code]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
