declare module "react-native-vector-icons/FontAwesome" {
  import { Component } from "react";
  import { StyleProp, TextStyle } from "react-native";

  export interface IconProps {
    name: string;
    size?: number;
    color?: string;
    style?: StyleProp<TextStyle>;
  }

  export default class FontAwesome extends Component<IconProps> {}
}

declare module "react-native-vector-icons/FontAwesome5" {
  import { Component } from "react";
  import { StyleProp, TextStyle } from "react-native";

  export interface IconProps {
    name: string;
    size?: number;
    color?: string;
    solid?: boolean;
    style?: StyleProp<TextStyle>;
  }

  export default class FontAwesome5 extends Component<IconProps> {}
}
