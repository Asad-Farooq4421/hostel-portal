// Part 1: Rooms, fees and statistics
// Draws the hostel as a building. Every room is a window with one pane per bed.
// A taken bed is yellow (light on), a free bed is blue (light off). Used on three pages.
import { Component, computed, input, output } from '@angular/core';
import { Room } from '../../models/models';

@Component({
  selector: 'app-building',
  templateUrl: './building.html',
  styleUrl: './building.css'
})
export class Building {
  // input() = data coming in from the parent page
  rooms = input.required<Room[]>();
  selectedId = input<string | null>(null);
  dimmedIds = input<string[]>([]); // rooms that do not match the filters

  // output() = an event going out to the parent page
  roomClicked = output<Room>();

  // Turns the flat list of rooms into blocks, and each block into floors.
  // The top floor comes first, as on a real building.
  blocks = computed(() => {
    const blockNames = [...new Set(this.rooms().map((room) => room.block))].sort();
    return blockNames.map((name) => {
      const roomsInBlock = this.rooms().filter((room) => room.block === name);
      const floorNumbers = [...new Set(roomsInBlock.map((room) => room.floor))].sort((a, b) => b - a);
      return {
        name,
        floors: floorNumbers.map((number) => ({
          number,
          rooms: roomsInBlock.filter((room) => room.floor === number)
        }))
      };
    });
  });

  // One true/false per bed. Example: 2 of 3 taken gives [true, true, false]
  beds(room: Room): boolean[] {
    return Array.from({ length: room.capacity }, (_, index) => index < room.occupied);
  }

  describe(room: Room): string {
    const free = room.freeBeds === 0 ? 'full' : `${room.freeBeds} of ${room.capacity} beds free`;
    return `Room ${room.roomNumber}, ${free}`;
  }
}
